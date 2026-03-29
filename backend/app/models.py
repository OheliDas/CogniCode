from pydantic import BaseModel, Field


class ArcheologistRequest(BaseModel):
    code: str = Field(..., min_length=1)
    language: str = Field(default="python")


class ArcheologistResponse(BaseModel):
    summary_markdown: str
    detected_patterns: list[str]
    confidence_score: float


class CodeToDocRequest(BaseModel):
    code: str = Field(..., min_length=1)
    existing_doc: str = Field(default="")
    language: str = Field(default="python")


class CodeToDocResponse(BaseModel):
    updated_markdown: str
    changes_detected: list[str]
    sync_status: str


class DocToCodeRequest(BaseModel):
    markdown: str = Field(..., min_length=1)
    target_language: str = Field(default="python")


class DocToCodeResponse(BaseModel):
    generated_code: str
    language: str
    completeness_score: float


class BlastRadiusRequest(BaseModel):
    code: str = Field(..., min_length=1)
    language: str = Field(default="python")


class BlastRadiusNode(BaseModel):
    id: str
    type: str = Field(default="serviceNode")
    position: dict[str, float]
    data: dict[str, str]


class BlastRadiusEdge(BaseModel):
    id: str
    source: str
    target: str
    animated: bool = Field(default=True)
    style: dict[str, str | float] = Field(default_factory=dict)
    sourceHandle: str | None = Field(default=None)
    targetHandle: str | None = Field(default=None)


class BlastRadiusResponse(BaseModel):
    nodes: list[BlastRadiusNode]
    edges: list[BlastRadiusEdge]
    analysis_summary: str
    total_functions: int
    total_dependencies: int


class RAGQueryRequest(BaseModel):
    query: str = Field(..., min_length=1)
    top_k: int = Field(default=5, ge=1, le=20)


class RAGDocument(BaseModel):
    content: str
    source: str
    relevance_score: float


class RAGQueryResponse(BaseModel):
    answer: str
    retrieved_documents: list[RAGDocument]
    context_used: str


class GatekeeperRequest(BaseModel):
    code: str = Field(..., min_length=1)
    language: str = Field(default="python")
    max_cyclomatic_complexity: int = Field(default=10)
    max_cognitive_complexity: int = Field(default=15)


class ComplexityMetric(BaseModel):
    function_name: str
    cyclomatic_complexity: int
    cognitive_complexity: int
    estimated_big_o: str
    lines_of_code: int


class GatekeeperResponse(BaseModel):
    verdict: str
    overall_score: float
    metrics: list[ComplexityMetric]
    violations: list[str]
    recommendation: str


class HealthResponse(BaseModel):
    status: str
    version: str
    services: dict[str, str]


class SimulationRequest(BaseModel):
    nodes: list[BlastRadiusNode]
    edges: list[BlastRadiusEdge]
    requests_per_second: int = Field(default=1000, ge=1, le=1000000)
    metrics: list[ComplexityMetric] = Field(default_factory=list)


class SimulationResponse(BaseModel):
    nodes: list[BlastRadiusNode]
    edges: list[BlastRadiusEdge]
    simulation_summary: str
    failed: bool
    bottleneck_nodes: list[str]
    warnings: list[str]


class SandboxSpawnRequest(BaseModel):
    repo_path: str = Field(..., min_length=1)
    branch_prefix: str = Field(default="sandbox")


class SandboxSpawnResponse(BaseModel):
    branch_name: str
    original_branch: str
    status: str


class SandboxMergeRequest(BaseModel):
    repo_path: str = Field(..., min_length=1)
    sandbox_branch: str = Field(..., min_length=1)
    target_branch: str = Field(default="main")


class SandboxMergeResponse(BaseModel):
    status: str
    merged_branch: str
    target_branch: str
    deleted: bool
    message: str
