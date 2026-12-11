import ast
from typing import Any
from app.tools.base import BaseTool, ToolResult
from app.tools.registry import registry

class CodeAnalyzerTool(BaseTool):
    name = "code_analyzer"
    description = "Analyzes Python code for syntax and structure."
    required_permissions = ["code:read"]

    async def execute(self, input_data: dict[str, Any]) -> ToolResult:
        code = input_data.get("code", "")
        try:
            tree = ast.parse(code)
            functions = [n.name for n in ast.walk(tree) if isinstance(n, ast.FunctionDef)]
            classes = [n.name for n in ast.walk(tree) if isinstance(n, ast.ClassDef)]
            return ToolResult(
                success=True,
                output=f"Parsed successfully. Functions: {functions}, Classes: {classes}"
            )
        except SyntaxError as e:
            return ToolResult(success=False, output=f"Syntax Error: {str(e)}")

registry.register(CodeAnalyzerTool())