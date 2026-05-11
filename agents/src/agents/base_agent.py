import asyncio


MODEL = "llama-3.3-70b-versatile"


class BaseAgent:
    name = "Base Agent"
    system_prompt = "You are ARBITER. Analyze the provided code diff."

    def __init__(self, client):
        self.client = client

    async def review(self, diff):
        return await asyncio.to_thread(self._review_sync, diff)

    def _review_sync(self, diff):
        response = self.client.chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": self.system_prompt},
                {"role": "user", "content": diff},
            ],
        )

        return response.choices[0].message.content
