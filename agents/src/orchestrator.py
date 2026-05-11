import asyncio

from agents import ArchAgent, BugAgent, SecurityAgent


class Orchestrator:
    def __init__(self, groq_client):
        self.agents = [
            BugAgent(groq_client),
            SecurityAgent(groq_client),
            ArchAgent(groq_client),
        ]

    async def review_commit(self, diff):
        tasks = [self._run_agent(agent, diff) for agent in self.agents]
        return await asyncio.gather(*tasks)

    async def _run_agent(self, agent, diff):
        try:
            review = await agent.review(diff)
            return {"agent": agent.name, "review": review, "error": None}
        except Exception as error:
            return {"agent": agent.name, "review": None, "error": str(error)}
