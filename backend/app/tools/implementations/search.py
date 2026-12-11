from typing import Any
from app.tools.base import BaseTool, ToolResult
from app.tools.registry import registry

class SearchTool(BaseTool):
    name = "search"
    description = "Searches the web for information. Input: {'query': 'renewable energy'}"
    required_permissions = ["web:read"]

    async def execute(self, input_data: dict[str, Any]) -> ToolResult:
        query = input_data.get("query", "")
        # In a real app, this would call Tavily, SerpAPI, etc.
        mock_results = (
            f"Top results for '{query}':\n"
            f"1. Global renewable capacity grew by 50% in 2023 (IEA).\n"
            f"2. Solar PV accounted for 75% of new additions.\n"
            f"3. Policy incentives remain the primary driver in emerging markets."
        )
        return ToolResult(success=True, output=mock_results)

registry.register(SearchTool())