import uuid
from typing import Any
from qdrant_client import AsyncQdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct, Filter, FieldCondition, MatchValue
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.database.models import MemoryRecord
from app.memory.embeddings import get_embedder

class MemoryService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.embedder = get_embedder()
        settings = get_settings()
        
        # Try to connect to Qdrant server, fallback to in-memory
        try:
            self.qdrant = AsyncQdrantClient(url=settings.qdrant_url, timeout=2.0)
        except Exception:
            self.qdrant = AsyncQdrantClient(location=":memory:")
            
        self.collection = "mesh_memory"

    async def initialize(self):
        collections = await self.qdrant.get_collections()
        if not any(c.name == self.collection for c in collections.collections):
            await self.qdrant.create_collection(
                collection_name=self.collection,
                vectors_config=VectorParams(
                    size=self.embedder.dimension, distance=Distance.COSINE
                ),
            )

    async def store(
        self, user_id: str, content: str, kind: str, workflow_id: str | None = None, metadata: dict | None = None
    ) -> str:
        # 1. Save to Postgres
        mem = MemoryRecord(
            id=str(uuid.uuid4()),
            user_id=user_id,
            workflow_id=workflow_id,
            kind=kind,
            content=content,
            metadata_json=metadata or {},
        )
        self.db.add(mem)
        await self.db.commit()
        
        # 2. Embed and save to Qdrant
        vector = await self.embedder.embed(content)
        await self.qdrant.upsert(
            collection_name=self.collection,
            points=[
                PointStruct(
                    id=mem.id,
                    vector=vector,
                    payload={"user_id": user_id, "kind": kind, "content": content},
                )
            ],
        )
        return mem.id

    async def retrieve(self, user_id: str, query: str, limit: int = 3) -> list[dict]:
        vector = await self.embedder.embed(query)
        
        # Filter strictly by user_id for data isolation
        user_filter = Filter(
            must=[FieldCondition(key="user_id", match=MatchValue(value=user_id))]
        )
        
        results = await self.qdrant.search(
            collection_name=self.collection,
            query_vector=vector,
            query_filter=user_filter,
            limit=limit,
        )
        return [{"id": r.id, "content": r.payload["content"], "score": r.score} for r in results]

    async def delete(self, user_id: str, memory_id: str) -> bool:
        # Delete from Postgres
        stmt = select(MemoryRecord).where(MemoryRecord.id == memory_id, MemoryRecord.user_id == user_id)
        res = await self.db.execute(stmt)
        mem = res.scalar_one_or_none()
        if not mem:
            return False
            
        await self.db.delete(mem)
        await self.db.commit()
        
        # Delete from Qdrant
        await self.qdrant.delete(
            collection_name=self.collection,
            points_selector=[memory_id]
        )
        return True