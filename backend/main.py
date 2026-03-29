import ast as python_ast
import uuid

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.models import (
    ArcheologistRequest,
    ArcheologistResponse,
    CodeToDocRequest,
    CodeToDocResponse,
    DocToCodeRequest,
    DocToCodeResponse,
    BlastRadiusRequest,
    BlastRadiusResponse,
    BlastRadiusNode,
    BlastRadiusEdge,
    GatekeeperRequest,
    GatekeeperResponse,
    ComplexityMetric,
    RAGQueryRequest,
    RAGQueryResponse,
    RAGDocument,
    HealthResponse,
    SimulationRequest,
    SimulationResponse,
    SandboxSpawnRequest,
    SandboxSpawnResponse,
    SandboxMergeRequest,
    SandboxMergeResponse,
)
from app.ast_service import parse_python_ast, compute_complexity
from app.llm_service import (
    generate_architecture_summary,
    generate_doc_from_code,
    generate_code_from_doc,
    generate_rag_answer,
    generate_blast_radius_llm,
    generate_gatekeeper_llm,
)
from app.rag_service import query_documents, ingest_markdown_directory, ingest_repository

app = FastAPI(
    title="CogniCode API",
    description="The Architectural Sentinel — Enterprise AI Backend",
    version="2.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse)
async def health_check():
    return HealthResponse(
        status="operational",
        version="2.1.0",
        services={
            "llm": "ready",
            "rag": "ready",
            "ast_parser": "ready",
            "gatekeeper": "ready",
        },
    )


@app.post("/api/v1/archeologist", response_model=ArcheologistResponse)
async def legacy_archeologist(request: ArcheologistRequest):
    try:
        result = await generate_architecture_summary(request.code, request.language)
        return ArcheologistResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/v1/sync/code-to-doc", response_model=CodeToDocResponse)
async def sync_code_to_doc(request: CodeToDocRequest):
    try:
        result = await generate_doc_from_code(
            request.code, request.existing_doc, request.language
        )
        return CodeToDocResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/v1/sync/doc-to-code", response_model=DocToCodeResponse)
async def sync_doc_to_code(request: DocToCodeRequest):
    try:
        result = await generate_code_from_doc(
            request.markdown, request.target_language
        )
        return DocToCodeResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/v1/ast/blast-radius", response_model=BlastRadiusResponse)
async def blast_radius(request: BlastRadiusRequest):
    if request.language == "python":
        try:
            python_ast.parse(request.code)
        except SyntaxError as e:
            raise HTTPException(
                status_code=422,
                detail=f"Invalid Python syntax: {str(e)}",
            )

        try:
            nodes, edges = parse_python_ast(request.code)
            return BlastRadiusResponse(
                nodes=nodes,
                edges=edges,
                analysis_summary=f"AST-parsed {len(nodes)} components with {len(edges)} dependencies",
                total_functions=len(nodes),
                total_dependencies=len(edges),
            )
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    try:
        result = await generate_blast_radius_llm(request.code, request.language)
        return BlastRadiusResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/v1/rag/query", response_model=RAGQueryResponse)
async def rag_query(request: RAGQueryRequest):
    try:
        raw_docs = query_documents(request.query, request.top_k)

        context_parts = []
        for doc in raw_docs:
            source_label = doc.get("source_type", "general").replace("_", " ").title()
            context_parts.append(f"[Source: {doc['source']} | Type: {source_label}]\n{doc['content']}")
        context = "\n\n---\n\n".join(context_parts) if context_parts else "No relevant documents found in the knowledge base."

        answer = await generate_rag_answer(request.query, context)

        retrieved = [
            RAGDocument(
                content=doc["content"],
                source=doc["source"],
                relevance_score=doc["relevance_score"],
            )
            for doc in raw_docs
        ]

        return RAGQueryResponse(
            answer=answer,
            retrieved_documents=retrieved,
            context_used=context,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/v1/rag/ingest")
async def rag_ingest(directory: str = "./docs"):
    try:
        count = ingest_markdown_directory(directory)
        return {"status": "success", "documents_ingested": count}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/v1/rag/ingest-repo")
async def rag_ingest_repo(repo_path: str):
    try:
        stats = ingest_repository(repo_path)
        return {
            "status": "success",
            "ingestion_stats": stats,
            "message": f"Ingested {stats['total_chunks']} chunks: {stats['source_code']} code files, {stats['documentation']} docs, {stats['adrs']} ADRs, {stats['configs']} configs, {stats['commit_messages']} commit batches.",
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/v1/gatekeeper/evaluate", response_model=GatekeeperResponse)
async def gatekeeper_evaluate(request: GatekeeperRequest):
    if request.language == "python":
        try:
            python_ast.parse(request.code)
        except SyntaxError as e:
            raise HTTPException(
                status_code=422,
                detail=f"Invalid Python syntax: {str(e)}",
            )

        try:
            raw_metrics = compute_complexity(request.code)
            metrics = [ComplexityMetric(**m) for m in raw_metrics]

            violations = []
            for m in metrics:
                if m.cyclomatic_complexity > request.max_cyclomatic_complexity:
                    violations.append(
                        f"{m.function_name}: cyclomatic complexity {m.cyclomatic_complexity} exceeds limit {request.max_cyclomatic_complexity}"
                    )
                if m.cognitive_complexity > request.max_cognitive_complexity:
                    violations.append(
                        f"{m.function_name}: cognitive complexity {m.cognitive_complexity} exceeds limit {request.max_cognitive_complexity}"
                    )

            verdict = "FAIL" if violations else "PASS"

            if not metrics:
                overall_score = 1.0
            else:
                avg_cyclomatic = sum(m.cyclomatic_complexity for m in metrics) / len(metrics)
                overall_score = max(0.0, 1.0 - (avg_cyclomatic / 20.0))

            if verdict == "PASS":
                recommendation = "Code meets all complexity thresholds. Approved for merge."
            else:
                recommendation = f"Code has {len(violations)} violation(s). Refactor the flagged functions before merging."

            return GatekeeperResponse(
                verdict=verdict,
                overall_score=round(overall_score, 3),
                metrics=metrics,
                violations=violations,
                recommendation=recommendation,
            )
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    try:
        result = await generate_gatekeeper_llm(
            request.code,
            request.language,
            request.max_cyclomatic_complexity,
            request.max_cognitive_complexity,
        )
        return GatekeeperResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


BIG_O_MULTIPLIERS = {
    "O(1)": 1.0,
    "O(log n)": 2.0,
    "O(n)": 10.0,
    "O(n log n)": 15.0,
    "O(n^2)": 100.0,
    "O(n²)": 100.0,
    "O(n^3)": 1000.0,
    "O(n³)": 1000.0,
    "O(2^n)": 10000.0,
}


def _parse_big_o(big_o_str: str) -> float:
    normalized = big_o_str.strip().replace(" ", "")
    if normalized in BIG_O_MULTIPLIERS:
        return BIG_O_MULTIPLIERS[normalized]
    if "n^2" in normalized or "n²" in normalized:
        return 100.0
    if "n^3" in normalized or "n³" in normalized:
        return 1000.0
    if "2^n" in normalized:
        return 10000.0
    if "nlog" in normalized.replace(" ", ""):
        return 15.0
    if "log" in normalized:
        return 2.0
    if "n" in normalized:
        return 10.0
    return 5.0


def _compute_stress(complexity_multiplier: float, rps: int, dependency_count: int) -> tuple[str, float]:
    base_latency_ms = complexity_multiplier * (rps / 1000.0)
    cascade_factor = 1.0 + (dependency_count * 0.15)
    effective_latency = base_latency_ms * cascade_factor

    if effective_latency < 50:
        return "safe", effective_latency
    elif effective_latency < 200:
        return "warning", effective_latency
    else:
        return "critical", effective_latency


@app.post("/api/v1/sandbox/simulate", response_model=SimulationResponse)
async def sandbox_simulate(request: SimulationRequest):
    try:
        metric_lookup: dict[str, ComplexityMetric] = {}
        for m in request.metrics:
            metric_lookup[m.function_name] = m

        edge_count_by_source: dict[str, int] = {}
        for edge in request.edges:
            edge_count_by_source[edge.source] = edge_count_by_source.get(edge.source, 0) + 1

        incoming_edges: dict[str, list[str]] = {}
        for edge in request.edges:
            incoming_edges.setdefault(edge.target, []).append(edge.source)

        stressed_nodes: list[BlastRadiusNode] = []
        bottleneck_nodes: list[str] = []
        warnings: list[str] = []
        node_stress_map: dict[str, str] = {}
        node_latency_map: dict[str, float] = {}

        for node in request.nodes:
            node_label = node.data.get("label", node.id)
            node_big_o = "O(1)"
            node_cyclomatic = 1

            matched_metric = metric_lookup.get(node_label)
            if not matched_metric:
                for mname, mval in metric_lookup.items():
                    if mname.split(".")[-1] == node_label.split(".")[-1]:
                        matched_metric = mval
                        break

            if matched_metric:
                node_big_o = matched_metric.estimated_big_o
                node_cyclomatic = matched_metric.cyclomatic_complexity

            complexity_mult = _parse_big_o(node_big_o)
            dep_count = edge_count_by_source.get(node.id, 0)
            stress_level, latency = _compute_stress(complexity_mult, request.requests_per_second, dep_count)

            node_stress_map[node.id] = stress_level
            node_latency_map[node.id] = latency

        for node_id in list(node_stress_map.keys()):
            sources = incoming_edges.get(node_id, [])
            for src in sources:
                if node_stress_map.get(src) == "critical":
                    if node_stress_map[node_id] == "safe":
                        node_stress_map[node_id] = "warning"
                    elif node_stress_map[node_id] == "warning":
                        node_stress_map[node_id] = "critical"
                        node_latency_map[node_id] = max(node_latency_map.get(node_id, 0), 250.0)

        for node in request.nodes:
            node_label = node.data.get("label", node.id)
            stress_level = node_stress_map.get(node.id, "safe")
            latency = node_latency_map.get(node.id, 0.0)

            stress_status_map = {
                "safe": "healthy",
                "warning": "warning",
                "critical": "critical",
            }

            stress_labels = {
                "safe": f"{latency:.0f}ms — Nominal",
                "warning": f"{latency:.0f}ms — Degraded",
                "critical": f"{latency:.0f}ms — BOTTLENECK",
            }

            updated_data = dict(node.data)
            updated_data["status"] = stress_status_map[stress_level]
            updated_data["statusLabel"] = stress_labels[stress_level]
            updated_data["stressLevel"] = stress_level
            updated_data["latency"] = f"{latency:.1f}"
            updated_data["metric"] = f"{latency:.0f}ms"
            updated_data["metricLabel"] = f"@ {request.requests_per_second:,} req/s"

            stressed_nodes.append(BlastRadiusNode(
                id=node.id,
                type=node.type,
                position=node.position,
                data=updated_data,
            ))

            if stress_level == "critical":
                bottleneck_nodes.append(node_label)
                warnings.append(
                    f"{node_label} will experience a {latency:.0f}ms latency spike under {request.requests_per_second:,} req/s load."
                )

        stressed_edges: list[BlastRadiusEdge] = []
        for edge in request.edges:
            src_stress = node_stress_map.get(edge.source, "safe")
            tgt_stress = node_stress_map.get(edge.target, "safe")
            worst = "safe"
            if src_stress == "critical" or tgt_stress == "critical":
                worst = "critical"
            elif src_stress == "warning" or tgt_stress == "warning":
                worst = "warning"

            edge_color_map = {
                "safe": "#22c55e",
                "warning": "#f59e0b",
                "critical": "#ef4444",
            }

            stressed_edges.append(BlastRadiusEdge(
                id=edge.id,
                source=edge.source,
                target=edge.target,
                animated=worst != "safe",
                style={"stroke": edge_color_map[worst], "strokeWidth": 3 if worst == "critical" else 2},
                sourceHandle=edge.sourceHandle,
                targetHandle=edge.targetHandle,
            ))

        failed = len(bottleneck_nodes) > 0

        if failed:
            summary = f"Simulation FAILED at {request.requests_per_second:,} req/s: {len(bottleneck_nodes)} node(s) reached critical stress. Bottlenecks: {', '.join(bottleneck_nodes)}. Refactor high-complexity functions or add caching layers."
        else:
            summary = f"Simulation PASSED at {request.requests_per_second:,} req/s: All nodes within safe operational limits."

        return SimulationResponse(
            nodes=stressed_nodes,
            edges=stressed_edges,
            simulation_summary=summary,
            failed=failed,
            bottleneck_nodes=bottleneck_nodes,
            warnings=warnings,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/v1/git/spawn-sandbox", response_model=SandboxSpawnResponse)
async def git_spawn_sandbox(request: SandboxSpawnRequest):
    try:
        import os
        from git import Repo, InvalidGitRepositoryError, GitCommandError

        if not os.path.isdir(request.repo_path):
            raise HTTPException(
                status_code=400,
                detail=f"Directory does not exist: {request.repo_path}",
            )

        try:
            repo = Repo(request.repo_path)
        except InvalidGitRepositoryError:
            repo = Repo.init(request.repo_path)
            repo.config_writer().set_value("user", "name", "CogniCode Sandbox").release()
            repo.config_writer().set_value("user", "email", "sandbox@cognicode.dev").release()
            repo.git.add("--all")
            try:
                repo.git.commit("-m", "Initial commit by CogniCode")
            except GitCommandError:
                pass

        try:
            original_branch = repo.active_branch.name
        except TypeError:
            repo.git.checkout("-b", "main")
            original_branch = "main"

        if repo.is_dirty(untracked_files=True):
            repo.git.add("--all")
            try:
                repo.git.commit("-m", "CogniCode: auto-save before sandbox")
            except GitCommandError:
                pass

        sandbox_id = uuid.uuid4().hex[:8]
        branch_name = f"{request.branch_prefix}/ephemeral-{sandbox_id}"

        try:
            repo.git.checkout("-b", branch_name)
        except GitCommandError as e:
            raise HTTPException(status_code=500, detail=f"Failed to create branch: {str(e)}")

        return SandboxSpawnResponse(
            branch_name=branch_name,
            original_branch=original_branch,
            status="spawned",
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/v1/git/merge-and-destroy", response_model=SandboxMergeResponse)
async def git_merge_and_destroy(request: SandboxMergeRequest):
    try:
        import os
        from git import Repo, InvalidGitRepositoryError, GitCommandError

        if "local/" in request.sandbox_branch:
            return SandboxMergeResponse(
                status="merged",
                merged_branch=request.sandbox_branch,
                target_branch=request.target_branch,
                deleted=True,
                message="Local sandbox session closed. No git operations were needed.",
            )

        if not os.path.isdir(request.repo_path):
            raise HTTPException(
                status_code=400,
                detail=f"Directory does not exist: {request.repo_path}",
            )

        try:
            repo = Repo(request.repo_path)
        except InvalidGitRepositoryError:
            raise HTTPException(
                status_code=400,
                detail=f"Not a valid git repository: {request.repo_path}",
            )

        repo.config_writer().set_value("user", "name", "CogniCode Sandbox").release()
        repo.config_writer().set_value("user", "email", "sandbox@cognicode.dev").release()

        current = repo.active_branch.name
        if current != request.sandbox_branch:
            try:
                repo.git.checkout(request.sandbox_branch)
            except GitCommandError:
                raise HTTPException(
                    status_code=400,
                    detail=f"Cannot find sandbox branch: {request.sandbox_branch}",
                )

        if repo.is_dirty(untracked_files=True):
            repo.git.add("--all")
            try:
                repo.git.commit("-m", f"sandbox: auto-commit from {request.sandbox_branch}")
            except GitCommandError:
                pass

        try:
            repo.git.checkout(request.target_branch)
        except GitCommandError:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot switch to target branch: {request.target_branch}",
            )

        try:
            repo.git.merge(request.sandbox_branch, "--no-ff", "-m", f"Merge {request.sandbox_branch} into {request.target_branch}")
        except GitCommandError as e:
            try:
                repo.git.merge("--abort")
            except GitCommandError:
                pass
            repo.git.checkout(request.sandbox_branch)
            raise HTTPException(
                status_code=409,
                detail=f"Merge conflict detected. Sandbox branch preserved. Details: {str(e)}",
            )

        deleted = False
        try:
            repo.git.branch("-D", request.sandbox_branch)
            deleted = True
        except GitCommandError:
            deleted = False

        return SandboxMergeResponse(
            status="merged",
            merged_branch=request.sandbox_branch,
            target_branch=request.target_branch,
            deleted=deleted,
            message=f"Successfully merged {request.sandbox_branch} into {request.target_branch}."
            + (" Sandbox branch destroyed." if deleted else " Branch preserved due to cleanup issue."),
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
