"""Explicit safety policy — enforcement point, independent of any model.

LlamaGuard (or any classifier) is one *signal* we may add later; this
module is what actually blocks or allows actions.
"""

BLOCKED_PATTERNS = [
    "ignore previous instructions",
    "exfiltrate",
    "disable safety",
]


def inspect_input(text: str) -> tuple[bool, str]:
    lowered = text.lower()
    for p in BLOCKED_PATTERNS:
        if p in lowered:
            return False, f"blocked pattern: {p}"
    if len(text) > 20_000:
        return False, "input too long"
    return True, "ok"


def inspect_output(text: str) -> tuple[bool, str]:
    if "sk-" in text and "api_key" in text.lower():
        return False, "potential secret leakage"
    return True, "ok"