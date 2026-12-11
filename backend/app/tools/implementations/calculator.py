import ast
import operator
from typing import Any
from app.tools.base import BaseTool, ToolResult

# Safe math evaluation (no eval())
OPERATORS = {
    ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul,
    ast.Div: operator.truediv, ast.Pow: operator.pow, ast.USub: operator.neg
}

def _safe_eval(node: ast.AST) -> float:
    if isinstance(node, ast.Num):
        return node.n
    elif isinstance(node, ast.BinOp):
        return OPERATORS[type(node.op)](_safe_eval(node.left), _safe_eval(node.right))
    elif isinstance(node, ast.UnaryOp):
        return OPERATORS[type(node.op)](_safe_eval(node.operand))
    else:
        raise TypeError(f"Unsupported operation: {node}")

class CalculatorTool(BaseTool):
    name = "calculator"
    description = "Evaluates safe mathematical expressions. Input: {'expression': '2 + 2 * 3'}"
    required_permissions = ["math:execute"]

    async def execute(self, input_data: dict[str, Any]) -> ToolResult:
        expr = input_data.get("expression", "")
        try:
            tree = ast.parse(expr, mode="eval").body
            result = _safe_eval(tree)
            return ToolResult(success=True, output=str(result))
        except Exception as e:
            return ToolResult(success=False, output=f"Math error: {str(e)}")

registry.register(CalculatorTool())