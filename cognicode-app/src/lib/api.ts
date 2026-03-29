const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface ArcheologistRequest {
  code: string;
  language?: string;
}

interface ArcheologistResponse {
  summary_markdown: string;
  detected_patterns: string[];
  confidence_score: number;
}

interface CodeToDocRequest {
  code: string;
  existing_doc?: string;
  language?: string;
}

interface CodeToDocResponse {
  updated_markdown: string;
  changes_detected: string[];
  sync_status: string;
}

interface DocToCodeRequest {
  markdown: string;
  target_language?: string;
}

interface DocToCodeResponse {
  generated_code: string;
  language: string;
  completeness_score: number;
}

interface BlastRadiusRequest {
  code: string;
  language?: string;
}

interface BlastRadiusNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: Record<string, string>;
}

interface BlastRadiusEdge {
  id: string;
  source: string;
  target: string;
  animated: boolean;
  style: Record<string, string | number>;
  sourceHandle?: string | null;
  targetHandle?: string | null;
}

interface BlastRadiusResponse {
  nodes: BlastRadiusNode[];
  edges: BlastRadiusEdge[];
  analysis_summary: string;
  total_functions: number;
  total_dependencies: number;
}

interface RAGQueryRequest {
  query: string;
  top_k?: number;
}

interface RAGDocument {
  content: string;
  source: string;
  relevance_score: number;
}

interface RAGQueryResponse {
  answer: string;
  retrieved_documents: RAGDocument[];
  context_used: string;
}

interface GatekeeperRequest {
  code: string;
  language?: string;
  max_cyclomatic_complexity?: number;
  max_cognitive_complexity?: number;
}

interface ComplexityMetric {
  function_name: string;
  cyclomatic_complexity: number;
  cognitive_complexity: number;
  estimated_big_o: string;
  lines_of_code: number;
}

interface GatekeeperResponse {
  verdict: "PASS" | "FAIL";
  overall_score: number;
  metrics: ComplexityMetric[];
  violations: string[];
  recommendation: string;
}

interface HealthResponse {
  status: string;
  version: string;
  services: Record<string, string>;
}

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

async function request<T>(endpoint: string, body: unknown): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Unknown error" }));
    throw new ApiError(error.detail || response.statusText, response.status);
  }

  return response.json();
}

export async function checkHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE}/health`);
  if (!response.ok) {
    throw new ApiError("Backend unreachable", response.status);
  }
  return response.json();
}

export async function analyzeArchitecture(
  params: ArcheologistRequest
): Promise<ArcheologistResponse> {
  return request<ArcheologistResponse>("/api/v1/archeologist", {
    code: params.code,
    language: params.language || "python",
  });
}

export async function syncCodeToDoc(
  params: CodeToDocRequest
): Promise<CodeToDocResponse> {
  return request<CodeToDocResponse>("/api/v1/sync/code-to-doc", {
    code: params.code,
    existing_doc: params.existing_doc || "",
    language: params.language || "python",
  });
}

export async function syncDocToCode(
  params: DocToCodeRequest
): Promise<DocToCodeResponse> {
  return request<DocToCodeResponse>("/api/v1/sync/doc-to-code", {
    markdown: params.markdown,
    target_language: params.target_language || "python",
  });
}

export async function getBlastRadius(
  params: BlastRadiusRequest
): Promise<BlastRadiusResponse> {
  return request<BlastRadiusResponse>("/api/v1/ast/blast-radius", {
    code: params.code,
    language: params.language || "python",
  });
}

export async function queryRAG(
  params: RAGQueryRequest
): Promise<RAGQueryResponse> {
  return request<RAGQueryResponse>("/api/v1/rag/query", {
    query: params.query,
    top_k: params.top_k || 5,
  });
}

export async function evaluateGatekeeper(
  params: GatekeeperRequest
): Promise<GatekeeperResponse> {
  return request<GatekeeperResponse>("/api/v1/gatekeeper/evaluate", {
    code: params.code,
    language: params.language || "python",
    max_cyclomatic_complexity: params.max_cyclomatic_complexity || 10,
    max_cognitive_complexity: params.max_cognitive_complexity || 15,
  });
}

interface SimulationRequest {
  nodes: BlastRadiusNode[];
  edges: BlastRadiusEdge[];
  requests_per_second: number;
  metrics?: ComplexityMetric[];
}

interface SimulationResponse {
  nodes: BlastRadiusNode[];
  edges: BlastRadiusEdge[];
  simulation_summary: string;
  failed: boolean;
  bottleneck_nodes: string[];
  warnings: string[];
}

export async function simulateSandbox(
  params: SimulationRequest
): Promise<SimulationResponse> {
  return request<SimulationResponse>("/api/v1/sandbox/simulate", {
    nodes: params.nodes,
    edges: params.edges,
    requests_per_second: params.requests_per_second,
    metrics: params.metrics || [],
  });
}

interface SandboxSpawnRequest {
  repo_path: string;
  branch_prefix?: string;
}

interface SandboxSpawnResponse {
  branch_name: string;
  original_branch: string;
  status: string;
}

interface SandboxMergeRequest {
  repo_path: string;
  sandbox_branch: string;
  target_branch?: string;
}

interface SandboxMergeResponse {
  status: string;
  merged_branch: string;
  target_branch: string;
  deleted: boolean;
  message: string;
}

export async function spawnSandbox(
  params: SandboxSpawnRequest
): Promise<SandboxSpawnResponse> {
  return request<SandboxSpawnResponse>("/api/v1/git/spawn-sandbox", {
    repo_path: params.repo_path,
    branch_prefix: params.branch_prefix || "sandbox",
  });
}

export async function mergeAndDestroySandbox(
  params: SandboxMergeRequest
): Promise<SandboxMergeResponse> {
  return request<SandboxMergeResponse>("/api/v1/git/merge-and-destroy", {
    repo_path: params.repo_path,
    sandbox_branch: params.sandbox_branch,
    target_branch: params.target_branch || "main",
  });
}

export type {
  ArcheologistRequest,
  ArcheologistResponse,
  CodeToDocRequest,
  CodeToDocResponse,
  DocToCodeRequest,
  DocToCodeResponse,
  BlastRadiusRequest,
  BlastRadiusNode,
  BlastRadiusEdge,
  BlastRadiusResponse,
  RAGQueryRequest,
  RAGDocument,
  RAGQueryResponse,
  GatekeeperRequest,
  ComplexityMetric,
  GatekeeperResponse,
  HealthResponse,
  SimulationRequest,
  SimulationResponse,
  SandboxSpawnRequest,
  SandboxSpawnResponse,
  SandboxMergeRequest,
  SandboxMergeResponse,
  ApiError,
};
