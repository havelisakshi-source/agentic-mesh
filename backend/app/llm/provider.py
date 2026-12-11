from abc import ABC, abstractmethod

from app.config import get_settings


class LLMProvider(ABC):
    name: str

    @abstractmethod
    async def complete(self, system: str, user: str, **kwargs) -> str: ...


class MockLLM(LLMProvider):
    """Deterministic, credential-free provider used in tests and dev."""

    name = "mock"

    async def complete(self, system: str, user: str, **kwargs) -> str:
        s = system.lower()
        if "supervisor" in s or "strict json" in s and "complexity" in s:
            return ('{"intent": "multi-step research and analysis", '
                    '"complexity": "multi", "clarification_needed": false, '
                    '"reason": "request requires coordinated research + analysis"}')
        if "planner" in s or "decompose" in s:
            return ('[{"agent": "research", "task": "Gather authoritative evidence on the topic"}, '
                    '{"agent": "analyst", "task": "Analyze findings and derive economic insights"}]')
        if "critic" in s:
            return ('{"needs_revision": false, '
                    '"feedback": "outputs are coherent, evidence-backed, and address the request"}')
        if "research" in s:
            return ("Research summary\n\n"
                    "Key findings:\n"
                    "- Renewable capacity additions have accelerated globally over the past decade.\n"
                    "- Levelized cost of solar and wind has declined sharply, improving competitiveness.\n"
                    "- Policy support remains a material driver in most markets.\n\n"
                    "Caveats: regional variation is significant; storage and grid integration costs "
                    "remain open questions.")
        if "analyst" in s:
            return ("Analysis\n\n"
                    "Three patterns emerge from the research:\n"
                    "1. Cost trajectories favor continued adoption, though returns diminish at high "
                    "penetration without storage.\n"
                    "2. Net economic impact is positive in most modeled scenarios, with "
                    "distributional effects concentrated in legacy energy sectors.\n"
                    "3. Policy design materially affects outcomes — carbon pricing and grid "
                    "investment are the highest-leverage levers.")
        if "synthesis" in s:
            return ("Consolidated response\n\n"
                    "The evidence supports renewable energy as an economically viable pathway, "
                    "with the following qualifications:\n\n"
                    "Research establishes cost and capacity trends. Analysis identifies three "
                    "structural patterns: cost trajectory, net economic impact, and policy leverage.\n\n"
                    "Important caveats: regional variation is large, storage economics remain "
                    "uncertain, and distributional policy questions need explicit attention.\n\n"
                    "(Mock mode — set LLM_PROVIDER=groq with a valid key for real model output.)")
        if "coding" in s:
            return "```python\ndef example():\n    return 'mock code output'\n```\n\nSuggested tests: cover happy path and empty input."
        return f"Response: {user[:200]}"


class OpenAICompatibleLLM(LLMProvider):
    """Works with OpenAI, Groq, Together, Ollama (OpenAI-compatible), etc."""

    def __init__(self, base_url: str, api_key: str, model: str, name: str) -> None:
        from openai import AsyncOpenAI

        self.client = AsyncOpenAI(base_url=base_url, api_key=api_key)
        self.model = model
        self.name = name

    async def complete(self, system: str, user: str, **kwargs) -> str:
        resp = await self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            **kwargs,
        )
        return resp.choices[0].message.content or ""


def get_llm() -> LLMProvider:
    s = get_settings()
    if s.llm_provider == "groq" and s.groq_api_key:
        return OpenAICompatibleLLM(
            "https://api.groq.com/openai/v1", s.groq_api_key, s.groq_model, "groq"
        )
    if s.llm_provider == "openai" and s.openai_api_key:
        return OpenAICompatibleLLM(
            "https://api.openai.com/v1", s.openai_api_key, s.openai_model, "openai"
        )
    return MockLLM()