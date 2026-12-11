import json
import uuid

from app.agents.base import AgentContext, AgentResult, BaseAgent
from app.llm.provider import LLMProvider


class PlannerAgent(BaseAgent):
    name = "planner"
    description = "Decomposes tasks into a structured execution plan."
    capabilities = ["task_decomposition", "dependency_graph"]

    def __init__(self, llm: LLMProvider) -> None:
        self.llm = llm

    async def run(self, ctx: AgentContext, task: dict | None = None) -> AgentResult:
        prompt = (
            "Decompose the task into 2-4 subtasks. "
            "Return strict JSON array: "
            '[{"agent": "research|analyst|coding", "task": "<short>"}]'
        )
        raw = await self.llm.complete(prompt, ctx.request)
        try:
            items = json.loads(_extract_json_array(raw))
            if not isinstance(items, list) or not items:
                raise ValueError
        except Exception:
            items = [
                {"agent": "research", "task": f"Research: {ctx.request}"},
                {"agent": "analyst", "task": f"Analyze findings for: {ctx.request}"},
            ]
        plan = [
            {"id": str(uuid.uuid4())[:8], "agent": it.get("agent", "research"),
             "task": it.get("task", ctx.request), "status": "pending"}
            for it in items
        ]
        return AgentResult(agent=self.name, task_id=None,
                           output=json.dumps(plan), metadata={"plan": plan})


def _extract_json_array(text: str) -> str:
    start = text.find("[")
    end = text.rfind("]")
    return text[start:end + 1] if start != -1 and end != -1 else text