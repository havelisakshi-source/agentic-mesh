"""LangGraph orchestration for Agentic Mesh.

Compiles a real StateGraph with:
  - typed state (WorkflowState)
  - memory retrieval and persistence nodes
  - conditional fan-out via Send for parallel agents
  - critic loop bounded by max_revisions
  - safety checks on input and output
  - structured event emission hooks (via `on_event` callback)
"""

from __future__ import annotations

import time
import uuid
from typing import Callable

from langgraph.graph import END, START, StateGraph
from langgraph.types import Send

from app.agents.base import AgentContext
from app.agents.critic import CriticAgent
from app.agents.planner import PlannerAgent
from app.agents.supervisor import SupervisorAgent
from app.agents.synthesis import SynthesisAgent
from app.agents.workers import WORKER_REGISTRY
from app.config import get_settings
from app.database.session import SessionLocal
from app.llm.provider import LLMProvider, get_llm
from app.memory.service import MemoryService
from app.orchestration.state import WorkflowState
from app.safety.policy import inspect_input, inspect_output

EventFn = Callable[[dict], None]


def _noop(_: dict) -> None:
    pass


def build_graph(llm: LLMProvider | None = None, on_event: EventFn | None = None):
    llm = llm or get_llm()
    emit = on_event or _noop
    settings = get_settings()

    supervisor = SupervisorAgent(llm)
    planner = PlannerAgent(llm)
    critic = CriticAgent(llm)
    synthesis = SynthesisAgent(llm)
    workers = {name: cls(llm) for name, cls in WORKER_REGISTRY.items()}

    # --- memory nodes -----------------------------------------------------

    async def retrieve_memory(state: WorkflowState) -> dict:
        emit({"type": "node", "node": "memory_retrieval", "status": "running"})
        async with SessionLocal() as db:
            svc = MemoryService(db)
            try:
                await svc.initialize()
                memories = await svc.retrieve(state["user_id"], state["request"])
                emit({"type": "node", "node": "memory_retrieval", "status": "completed", "count": len(memories)})
                return {"retrieved_memories": memories}
            except Exception as e:
                emit({"type": "node", "node": "memory_retrieval", "status": "failed", "error": str(e)})
                return {"retrieved_memories": []}

    async def persist_episodic(state: WorkflowState) -> dict:
        emit({"type": "node", "node": "memory_persist", "status": "running"})
        if not state.get("final_response"):
            return {"error": state.get("error")}
            
        async with SessionLocal() as db:
            svc = MemoryService(db)
            try:
                await svc.initialize()
                summary = f"Request: {state['request']}\nOutcome: {state['final_response'][:500]}"
                await svc.store(
                    user_id=state["user_id"],
                    content=summary,
                    kind="episodic",
                    workflow_id=state["workflow_id"],
                    metadata={"complexity": state.get("complexity", "multi")}
                )
                emit({"type": "node", "node": "memory_persist", "status": "completed"})
            except Exception as e:
                emit({"type": "node", "node": "memory_persist", "status": "failed", "error": str(e)})
        return {"error": state.get("error")}

    # --- core nodes -------------------------------------------------------

    async def validate(state: WorkflowState) -> dict:
        emit({"type": "node", "node": "validate", "status": "running"})
        ok, reason = inspect_input(state["request"])
        if not ok:
            return {"error": f"input rejected: {reason}"}
        return {"error": None}

    async def safety_input(state: WorkflowState) -> dict:
        emit({"type": "node", "node": "safety_input", "status": "running"})
        ok, reason = inspect_input(state["request"])
        return {"safety": {"input": ok, "reason": reason}}

    async def supervisor_node(state: WorkflowState) -> dict:
        emit({"type": "agent", "agent": "supervisor", "status": "running"})
        ctx = _ctx(state, emit)
        res = await supervisor.run(ctx)
        emit({"type": "agent", "agent": "supervisor", "status": "completed",
              "output": res.output[:400]})
        return {"intent": res.metadata.get("intent", ""),
                "complexity": res.metadata.get("complexity", "multi")}

    async def planner_node(state: WorkflowState) -> dict:
        emit({"type": "agent", "agent": "planner", "status": "running",
              "revision": state.get("revision_count", 0)})
        ctx = _ctx(state, emit)
        res = await planner.run(ctx)
        plan = res.metadata.get("plan", [])
        emit({"type": "agent", "agent": "planner", "status": "completed",
              "plan": plan})
        return {"plan": plan, "needs_revision": False}

    async def worker_node(state: WorkflowState) -> dict:
        task = state.get("task") or {}
        agent_name = task.get("agent", "research")
        agent = workers.get(agent_name, workers["research"])
        emit({"type": "agent", "agent": agent_name, "status": "running",
              "task": task.get("task", "")})
        ctx = _ctx(state, emit)
        res = await agent.run(ctx, task)
        emit({"type": "agent", "agent": agent_name, "status": "completed",
              "task": task.get("id"), "output": res.output[:400]})
        return {"agent_results": [{
            "agent": agent_name, "task_id": task.get("id"),
            "output": res.output,
        }]}

    async def aggregate(state: WorkflowState) -> dict:
        emit({"type": "node", "node": "aggregate", "status": "completed",
              "count": len(state.get("agent_results", []))})
        return {"needs_revision": state.get("needs_revision", False)}

    async def critic_node(state: WorkflowState) -> dict:
        emit({"type": "agent", "agent": "critic", "status": "running"})
        res = await critic.run(_ctx(state, emit))
        needs = bool(res.metadata.get("needs_revision"))
        emit({"type": "agent", "agent": "critic", "status": "completed",
              "needs_revision": needs,
              "feedback": res.metadata.get("feedback", "")})
        return {"needs_revision": needs,
                "critic_feedback": res.metadata.get("feedback", "")}

    async def synthesis_node(state: WorkflowState) -> dict:
        emit({"type": "agent", "agent": "synthesis", "status": "running"})
        res = await synthesis.run(_ctx(state, emit))
        emit({"type": "agent", "agent": "synthesis", "status": "completed"})
        return {"final_response": res.output}

    async def safety_output(state: WorkflowState) -> dict:
        ok, reason = inspect_output(state.get("final_response", ""))
        emit({"type": "node", "node": "safety_output",
              "status": "completed", "ok": ok})
        return {"safety": {**(state.get("safety") or {}), "output": ok, "reason": reason}}

    async def finalize(state: WorkflowState) -> dict:
        emit({"type": "workflow", "status": "completed"})
        return {"error": state.get("error")}

    async def revise(state: WorkflowState) -> dict:
        return {"revision_count": state.get("revision_count", 0) + 1}

    # --- routing ----------------------------------------------------------

    def fan_out(state: WorkflowState) -> list[Send] | str:
        plan = state.get("plan") or []
        tasks = [t for t in plan if t.get("status") == "pending"]
        if not tasks:
            return "aggregate"
        return [Send("worker", {**state, "task": t}) for t in tasks]

    def after_critic(state: WorkflowState) -> str:
        if state.get("needs_revision") and state.get("revision_count", 0) < settings.max_revisions:
            return "revise"
        return "synthesis"

    def _early_exit(state: WorkflowState) -> str:
        return "finalize" if state.get("error") else "safety_input"

    # --- graph builder ----------------------------------------------------

    builder = StateGraph(WorkflowState)
    
    # Register Nodes
    builder.add_node("memory_retrieval", retrieve_memory)
    builder.add_node("validate", validate)
    builder.add_node("safety_input", safety_input)
    builder.add_node("supervisor", supervisor_node)
    builder.add_node("planner", planner_node)
    builder.add_node("worker", worker_node)
    builder.add_node("aggregate", aggregate)
    builder.add_node("critic", critic_node)
    builder.add_node("revise", revise)
    builder.add_node("synthesis", synthesis_node)
    builder.add_node("memory_persist", persist_episodic)
    builder.add_node("safety_output", safety_output)
    builder.add_node("finalize", finalize)

    # Wire Edges
    builder.add_edge(START, "memory_retrieval")
    builder.add_edge("memory_retrieval", "validate")
    
    builder.add_conditional_edges("validate", _early_exit, ["safety_input", "finalize"])
    builder.add_edge("safety_input", "supervisor")
    builder.add_edge("supervisor", "planner")
    
    builder.add_conditional_edges("planner", fan_out, ["worker", "aggregate"])
    builder.add_edge("worker", "aggregate")
    
    builder.add_edge("aggregate", "critic")
    builder.add_conditional_edges("critic", after_critic, ["revise", "synthesis"])
    builder.add_edge("revise", "planner")
    
    builder.add_edge("synthesis", "memory_persist")
    builder.add_edge("memory_persist", "safety_output")
    builder.add_edge("safety_output", "finalize")
    builder.add_edge("finalize", END)

    return builder.compile()


def _ctx(state: WorkflowState, emit: EventFn) -> AgentContext:
    """Builds the context passed to agents, including tools & memory."""
    return AgentContext(
        workflow_id=state.get("workflow_id", ""),
        execution_id=state.get("execution_id", ""),
        user_id=state.get("user_id", ""),
        request=state.get("request", ""),
        plan=state.get("plan", []),
        prior_results=state.get("agent_results", []),
        retrieved_memories=state.get("retrieved_memories", []),
        emit_fn=emit
    )


async def run_workflow(
    *,
    request: str,
    user_id: str,
    workflow_id: str | None = None,
    execution_id: str | None = None,
    on_event: EventFn | None = None,
) -> WorkflowState:
    """Public entrypoint used by the API layer."""
    workflow_id = workflow_id or str(uuid.uuid4())
    execution_id = execution_id or str(uuid.uuid4())
    emit = on_event or _noop
    emit({"type": "workflow", "status": "started",
          "workflow_id": workflow_id, "execution_id": execution_id,
          "user_id": user_id,"ts": time.time()})

    graph = build_graph(on_event=emit)
    initial: WorkflowState = {
        "workflow_id": workflow_id,
        "execution_id": execution_id,
        "user_id": user_id,
        "request": request,
        "agent_results": [],
        "revision_count": 0,
        "needs_revision": False,
        "retrieved_memories": [],
    }
    final = await graph.ainvoke(initial)
    return final  # type: ignore[return-value]