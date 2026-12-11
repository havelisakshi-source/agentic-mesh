import operator
from typing import Annotated, TypedDict


class WorkflowState(TypedDict, total=False):
    workflow_id: str
    execution_id: str
    user_id: str
    request: str
    retrieved_memories: list[dict]

    intent: str
    complexity: str
    plan: list[dict]
    agent_results: Annotated[list[dict], operator.add]

    task: dict | None 

    critic_feedback: str
    needs_revision: bool
    revision_count: int

    final_response: str
    safety: dict
    error: str | None