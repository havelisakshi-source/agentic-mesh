import time
from typing import Any, Callable
from app.tools.registry import registry
from app.tools.base import ToolResult

class ToolExecutor:
    def __init__(self, emit: Callable[[dict], None], user_permissions: list[str]):
        self.emit = emit
        self.user_permissions = user_permissions

    async def execute(self, tool_name: str, input_data: dict[str, Any]) -> ToolResult:
        tool = registry.get(tool_name)
        if not tool:
            return ToolResult(success=False, output=f"Tool '{tool_name}' not found.")

        # 1. Permission Check
        for perm in tool.required_permissions:
            if perm not in self.user_permissions:
                self.emit({"type": "tool", "tool": tool_name, "status": "blocked", "reason": "permission_denied"})
                return ToolResult(success=False, output=f"Permission denied for {perm}")

        # 2. Execute
        self.emit({"type": "tool", "tool": tool_name, "status": "running", "input": input_data})
        start = time.time()
        
        try:
            result = await tool.execute(input_data)
            duration = int((time.time() - start) * 1000)
            
            self.emit({
                "type": "tool", "tool": tool_name, "status": "completed" if result.success else "failed",
                "output": result.output[:200], "duration_ms": duration
            })
            return result
        except Exception as e:
            self.emit({"type": "tool", "tool": tool_name, "status": "failed", "error": str(e)})
            return ToolResult(success=False, output=str(e))