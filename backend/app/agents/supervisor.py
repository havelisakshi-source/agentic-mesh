import json

from app.agents.base import AgentContext, AgentResult, BaseAgent
from app.llm.provider import LLMProvider


class SupervisorAgent(BaseAgent):
    name = "supervisor"
    description = "Understands intent, decides complexity, coordinates the plan."
    capabilities = ["intent_analysis", "complexity_routing", "clarification"]

    def __init__(self, llm: LLMProvider) -> None:
        self.llm = llm

    async def run(self, ctx: AgentContext, task: dict | None = None) -> AgentResult:
        prompt = (
            "Return strict JSON: "
            '{"intent": "<short>", "complexity": "simple|multi", '
            '"clarification_needed": <bool>, "reason": "<short>"}'
        )
        raw = await self.llm.complete(prompt, ctx.request)
        try:
            parsed = json.loads(_extract_json(raw))
        except Exception:
            parsed = {"intent": ctx.request[:120], "complexity": "multi",
                      "clarification_needed": False, "reason": raw[:200]}
        return AgentResult(agent=self.name, task_id=None,
                           output=json.dumps(parsed), metadata=parsed)


def _extract_json(text: str) -> str:
    start = text.find("{")
    end = text.rfind("}")
    return text[start:end + 1] if start != -1 and end != -1 else text