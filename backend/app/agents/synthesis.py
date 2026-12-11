from app.agents.base import AgentContext, AgentResult, BaseAgent
from app.llm.provider import LLMProvider


class SynthesisAgent(BaseAgent):
    name = "synthesis"
    description = "Consolidates agent outputs into a coherent final answer."
    capabilities = ["consolidation", "caveat_preservation"]

    def __init__(self, llm: LLMProvider) -> None:
        self.llm = llm

    async def run(self, ctx: AgentContext, task: dict | None = None) -> AgentResult:
        joined = "\n---\n".join(
            f"[{r['agent']}] {r['output']}" for r in ctx.prior_results
        )
        memory_context = ""
        if ctx.retrieved_memories:
            memory_context = "\nRelevant past context:\n" + "\n".join(
                f"- {m['content']}" for m in ctx.retrieved_memories
            )
        prompt = (
            "Synthesize the following agent outputs into a single answer. "
            "Preserve important caveats. Do not invent facts.\n\n"
            f"User request: {ctx.request}\n\nOutputs:\n{joined}"
        )
        out = await self.llm.complete("You are the Synthesis agent.", prompt)
        return AgentResult(agent=self.name, task_id=None, output=out)