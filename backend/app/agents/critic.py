import json

from app.agents.base import AgentContext, AgentResult, BaseAgent
from app.llm.provider import LLMProvider


class CriticAgent(BaseAgent):
    name = "critic"
    description = "Reviews outputs, flags gaps, requests revisions."
    capabilities = ["review", "consistency_check", "gap_detection"]

    def __init__(self, llm: LLMProvider) -> None:
        self.llm = llm

    async def run(self, ctx: AgentContext, task: dict | None = None) -> AgentResult:
        joined = "\n---\n".join(r.get("output", "") for r in ctx.prior_results)
        prompt = (
            "Review the outputs. Return strict JSON: "
            '{"needs_revision": <bool>, "feedback": "<short>"}\n\n'
            f"Outputs:\n{joined}"
        )
        raw = await self.llm.complete("You are the Critic agent.", prompt)
        try:
            parsed = json.loads(_extract_json(raw))
        except Exception:
            parsed = {"needs_revision": False, "feedback": raw[:200]}
        return AgentResult(agent=self.name, task_id=None,
                           output=json.dumps(parsed), metadata=parsed)


def _extract_json(text: str) -> str:
    s, e = text.find("{"), text.rfind("}")
    return text[s:e + 1] if s != -1 and e != -1 else text