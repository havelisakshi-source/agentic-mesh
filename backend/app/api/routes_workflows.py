import asyncio
import json
import uuid
import redis.asyncio as redis
from fastapi import APIRouter, Depends, HTTPException, Query
from jose import jwt, JWTError
from pydantic import BaseModel
from sse_starlette.sse import EventSourceResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.routes_auth import get_current_user
from app.config import get_settings
from app.database.models import User, Workflow, WorkflowExecution
from app.database.session import get_db
from app.orchestration.graph import run_workflow

router = APIRouter(prefix="/workflows", tags=["workflows"])
settings = get_settings()

# Try Redis, fallback to in-memory if unavailable (though Redis is now required)
try:
    redis_client = redis.from_url(settings.redis_url, decode_responses=True)
except Exception:
    redis_client = None

_RUNNING: set[str] = set()

class RunRequest(BaseModel):
    request: str

# --- Routes ---

@router.post("")
async def create_workflow(body: RunRequest, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    wf = Workflow(user_id=user.id, request=body.request, status="pending")
    db.add(wf)
    await db.commit()
    await db.refresh(wf)
    return {"workflow_id": wf.id, "status": "pending"}

@router.post("/{workflow_id}/run")
async def run(
    workflow_id: str, 
    body: RunRequest, 
    user: User = Depends(get_current_user), 
    db: AsyncSession = Depends(get_db)
):
    if workflow_id in _RUNNING:
        return {"workflow_id": workflow_id, "status": "already_running"}
    
    # Verify ownership
    res = await db.execute(select(Workflow).where(Workflow.id == workflow_id, Workflow.user_id == user.id))
    if not res.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Workflow not found")

    asyncio.create_task(_run(workflow_id, body, user.id))
    return {"workflow_id": workflow_id, "status": "running"}

@router.get("")
async def list_workflows(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    res = await db.execute(
        select(Workflow)
        .where(Workflow.user_id == user.id)
        .order_by(Workflow.created_at.desc())
        .limit(20)
    )
    workflows = res.scalars().all()
    return [{"id": w.id, "request": w.request, "status": w.status, "created_at": w.created_at} for w in workflows]

@router.get("/{workflow_id}")
async def get_workflow(workflow_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Workflow).where(Workflow.id == workflow_id, Workflow.user_id == user.id))
    wf = res.scalar_one_or_none()
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
        
    res = await db.execute(select(WorkflowExecution).where(WorkflowExecution.workflow_id == workflow_id).order_by(WorkflowExecution.created_at.desc()))
    execution = res.scalars().first()
    
    events = []
    if redis_client:
        events_raw = await redis_client.lrange(f"events:{workflow_id}", 0, -1)
        events = [json.loads(e) for e in events_raw]

    return {
        "workflow_id": workflow_id,
        "running": workflow_id in _RUNNING,
        "events": events,
        "result": {
            "final_response": execution.final_response if execution else None,
            "plan": execution.plan if execution else [],
            "revision_count": execution.revision_count if execution else 0,
            "agent_results": [] 
        } if execution else None
    }

@router.get("/{workflow_id}/events")
async def events(workflow_id: str, token: str = Query(...), db: AsyncSession = Depends(get_db)):
    # Manually verify token from query string because EventSource doesn't support headers
    try:
        payload = jwt.decode(token, settings.app_secret_key, algorithms=["HS256"])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

    # Verify ownership
    res = await db.execute(select(Workflow).where(Workflow.id == workflow_id, Workflow.user_id == user_id))
    if not res.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Workflow not found")

    if not redis_client:
        raise HTTPException(status_code=500, detail="Redis not configured")

    pubsub = redis_client.pubsub()
    await pubsub.subscribe(f"workflow:{workflow_id}")

    async def gen():
        try:
            # 1. Replay history
            history = await redis_client.lrange(f"events:{workflow_id}", 0, -1)
            finished = False
            for past in history:
                yield {"event": "message", "data": past}
                ev = json.loads(past)
                if ev.get("type") == "workflow" and ev.get("status") in {"completed", "failed"}:
                    finished = True
            
            if finished:
                return

            # 2. Stream live
            while True:
                msg = await pubsub.get_message(ignore_subscribe_messages=True, timeout=15)
                if msg:
                    yield {"event": "message", "data": msg["data"]}
                    ev = json.loads(msg["data"])
                    if ev.get("type") == "workflow" and ev.get("status") in {"completed", "failed"}:
                        break
                else:
                    yield {"event": "ping", "data": "{}"}
        finally:
            await pubsub.unsubscribe(f"workflow:{workflow_id}")

    return EventSourceResponse(gen())

# --- Internal ---

async def _run(workflow_id: str, body: RunRequest, user_id: str):
    _RUNNING.add(workflow_id)
    
    from app.database.session import SessionLocal
    async with SessionLocal() as db:
        execution = WorkflowExecution(workflow_id=workflow_id, status="running")
        db.add(execution)
        await db.commit()
        await db.refresh(execution)
        exec_id = execution.id

        async def _push_event(ev: dict):
            raw = json.dumps(ev)
            if redis_client:
                await redis_client.rpush(f"events:{workflow_id}", raw)
                await redis_client.publish(f"workflow:{workflow_id}", raw)

        def on_event(ev: dict):
            # Fire and forget the async push so the graph doesn't block
            asyncio.create_task(_push_event(ev))

    try:
        result = await run_workflow(
            request=body.request,
            user_id=user_id,
            workflow_id=workflow_id,
            execution_id=exec_id,
            on_event=on_event,
        )
        
        async with SessionLocal() as db:
            ex = await db.get(WorkflowExecution, exec_id)
            ex.status = "completed"
            ex.final_response = result.get("final_response")
            ex.plan = result.get("plan")
            ex.revision_count = result.get("revision_count", 0)
            
            wf = await db.get(Workflow, workflow_id)
            wf.status = "completed"
            
            await db.commit()
            
    except Exception as e:
        await on_event({"type": "workflow", "status": "failed", "error": str(e)})
        async with SessionLocal() as db:
            wf = await db.get(Workflow, workflow_id)
            wf.status = "failed"
            await db.commit()
    finally:
        _RUNNING.discard(workflow_id)
        if redis_client:
            await redis_client.expire(f"events:{workflow_id}", 86400)