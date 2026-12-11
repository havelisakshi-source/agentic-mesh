from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database.session import get_db
from app.database.models import MemoryRecord
from app.memory.service import MemoryService

router = APIRouter(prefix="/memories", tags=["memories"])

@router.get("")
async def list_memories(user_id: str = "demo-user", db: AsyncSession = Depends(get_db)):
    stmt = select(MemoryRecord).where(MemoryRecord.user_id == user_id).order_by(MemoryRecord.created_at.desc())
    res = await db.execute(stmt)
    memories = res.scalars().all()
    return [
        {
            "id": m.id,
            "kind": m.kind,
            "content": m.content,
            "created_at": m.created_at.isoformat(),
            "workflow_id": m.workflow_id,
        }
        for m in memories
    ]

@router.delete("/{memory_id}")
async def delete_memory(memory_id: str, user_id: str = "demo-user", db: AsyncSession = Depends(get_db)):
    svc = MemoryService(db)
    success = await svc.delete(user_id, memory_id)
    if not success:
        raise HTTPException(status_code=404, detail="Memory not found")
    return {"status": "deleted"}