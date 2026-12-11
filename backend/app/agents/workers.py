from app.agents.base import AgentContext, AgentResult, BaseAgent
from app.llm.provider import LLMProvider
from app.tools.executor import ToolExecutor

class ResearchAgent(BaseAgent):
    name = "research"
    description = "Gathers evidence using the search tool."
    capabilities = ["web_search", "summarization"]
    tools = ["search"]

    def __init__(self, llm: LLMProvider) -> None:
        self.llm = llm

    async def run(self, ctx: AgentContext, task: dict | None = None) -> AgentResult:
        q = (task or {}).get("task", ctx.request)
        
        # Create executor for this agent's context
        executor = ToolExecutor(
            emit=ctx.emit_fn, 
            user_permissions=["web:read", "math:execute"] # In Phase 5, this comes from DB
        )
        
        # 1. Agent decides to use the search tool
        search_result = await executor.execute("search", {"query": q})
        
        # 2. Synthesize search results
        out = await self.llm.complete(
            f"You are the Research agent. Use this search data to answer the task:\n\n{search_result.output}",
            q,
        )
        return AgentResult(
            agent=self.name, task_id=(task or {}).get("id"),
            output=out, metadata={"query": q, "tool_calls": 1}
        )

class AnalystAgent(BaseAgent):
    name = "analyst"
    description = "Analyzes data using the calculator."
    capabilities = ["analysis", "calculation"]
    tools = ["calculator"]

    def __init__(self, llm: LLMProvider) -> None:
        self.llm = llm

    async def run(self, ctx: AgentContext, task: dict | None = None) -> AgentResult:
        q = (task or {}).get("task", ctx.request)
        
        executor = ToolExecutor(
            emit=ctx.emit_fn, 
            user_permissions=["math:execute", "web:read"]
        )
        
        # 1. Agent uses calculator tool for a mock calculation
        calc_result = await executor.execute("calculator", {"expression": "(150 * 0.75) + 20"})
        
        prior = "\n".join(r.get("output", "") for r in ctx.prior_results[-3:])
        prompt = (
            f"Task: {q}\n\nPrior agent outputs:\n{prior}\n\n"
            f"Calculator result: {calc_result.output}\n"
            f"Produce concise economic analysis."
        )
        
        out = await self.llm.complete("You are the Analyst agent.", prompt)
        return AgentResult(
            agent=self.name, task_id=(task or {}).get("id"),
            output=out, metadata={"prior_count": len(ctx.prior_results), "tool_calls": 1}
        )

class CodingAgent(BaseAgent):
    name = "coding"
    description = "Generates code. Never executes on host."
    capabilities = ["code_generation"]
    tools = ["code_analyzer"]

    def __init__(self, llm: LLMProvider) -> None:
        self.llm = llm

    async def run(self, ctx: AgentContext, task: dict | None = None) -> AgentResult:
        q = (task or {}).get("task", ctx.request)
        out = await self.llm.complete("You are the Coding agent. Provide code plus tests.", q)
        return AgentResult(agent=self.name, task_id=(task or {}).get("id"), output=out)

WORKER_REGISTRY: dict[str, type[BaseAgent]] = {
    "research": ResearchAgent,
    "analyst": AnalystAgent,
    "coding": CodingAgent,
}