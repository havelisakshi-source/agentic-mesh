from abc import ABC, abstractmethod
import hashlib
from app.config import get_settings

class EmbeddingProvider(ABC):
    @abstractmethod
    async def embed(self, text: str) -> list[float]: ...
    @property
    @abstractmethod
    def dimension(self) -> int: ...

class MockEmbedding(EmbeddingProvider):
    """Deterministic mock embeddings based on text hash."""
    def __init__(self):
        self._dim = 384

    async def embed(self, text: str) -> list[float]:
        # Create a deterministic 384-dimensional vector from the hash
        h = hashlib.sha256(text.encode()).digest()
        # Extend hash to 384 bytes
        extended = (h * 12)[:384]
        return [float(b) / 255.0 for b in extended]

    @property
    def dimension(self) -> int:
        return self._dim

class OpenAIEmbedding(EmbeddingProvider):
    def __init__(self, api_key: str):
        from openai import AsyncOpenAI
        self.client = AsyncOpenAI(api_key=api_key)
        self._dim = 1536

    async def embed(self, text: str) -> list[float]:
        resp = await self.client.embeddings.create(
            input=text, model="text-embedding-3-small"
        )
        return resp.data[0].embedding

    @property
    def dimension(self) -> int:
        return self._dim

def get_embedder() -> EmbeddingProvider:
    settings = get_settings()
    if settings.llm_provider == "openai" and settings.openai_api_key:
        return OpenAIEmbedding(settings.openai_api_key)
    return MockEmbedding()