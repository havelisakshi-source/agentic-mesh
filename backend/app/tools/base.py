from abc import ABC, abstractmethod
from typing import Any
from pydantic import BaseModel

class ToolResult(BaseModel):
    success: bool
    output: str
    metadata: dict[str, Any] = {}

class BaseTool(ABC):
    name: str
    description: str
    required_permissions: list[str] = []

    @abstractmethod
    async def execute(self, input_data: dict[str, Any]) -> ToolResult:
        """Execute the tool and return a result."""
        pass