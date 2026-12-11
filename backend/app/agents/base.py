from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any, Callable

@dataclass
class AgentContext:
    workflow_id: str
    execution_id: str
    user_id: str
    request: str
    emit_fn: Callable[[dict], None]
    plan: list[dict] = field(default_factory=list)
    prior_results: list[dict] = field(default_factory=list)
    retrieved_memories: list[dict] = field(default_factory=list)

@dataclass
class AgentResult:
    agent: str
    task_id: str | None
    output: str
    metadata: dict[str, Any] = field(default_factory=dict)

class BaseAgent(ABC):
    name: str
    description: str
    capabilities: list[str] = []
    tools: list[str] = []

    @abstractmethod
    async def run(self, ctx: AgentContext, task: dict | None = None) -> AgentResult: ...