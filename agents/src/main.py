import asyncio
import json
import os
import time

import redis
from dotenv import load_dotenv
from groq import Groq

from orchestrator import Orchestrator


STREAM_NAME = "arbiter:jobs"
RESULTS_STREAM_NAME = "arbiter:results"
START_ID = "0-0"


def decode(value):
    if isinstance(value, bytes):
        return value.decode("utf-8")
    return value


def parse_job(fields):
    payload = fields.get(b"payload") or fields.get("payload")
    if payload is None:
        raise ValueError("Missing payload field in Redis stream message")

    return json.loads(decode(payload))


def main():
    load_dotenv()

    redis_url = os.getenv("REDIS_URL", "redis://127.0.0.1:6379")
    redis_client = redis.Redis.from_url(redis_url)
    groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))
    orchestrator = Orchestrator(groq_client)

    last_id = START_ID
    print(f"[Agent] Listening to Redis Stream: {STREAM_NAME}")

    while True:
        try:
            messages = redis_client.xread({STREAM_NAME: last_id}, count=1, block=5000)
        except redis.RedisError as error:
            print(f"[Redis] Read error: {error}")
            time.sleep(2)
            continue

        if not messages:
            continue

        for _, entries in messages:
            for message_id, fields in entries:
                last_id = decode(message_id)

                try:
                    job = parse_job(fields)
                except (json.JSONDecodeError, ValueError) as error:
                    print(f"[Agent] Invalid job payload at {last_id}: {error}")
                    continue

                commit_sha = job.get("commitSha", "unknown")
                diff = job.get("diff", "")

                print(f"\n--- ANALYZING COMMIT: {commit_sha} ---")

                try:
                    reviews = asyncio.run(orchestrator.review_commit(diff))
                except Exception as error:
                    print(f"[Orchestrator] Analysis failed for commit {commit_sha}: {error}")
                    continue

                result_payload = {
                    "owner": job.get("owner"),
                    "repo": job.get("repo"),
                    "commitSha": commit_sha,
                    "reviews": reviews,
                    "completedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                }

                try:
                    redis_client.xadd(
                        RESULTS_STREAM_NAME,
                        {"payload": json.dumps(result_payload)},
                    )
                    print(f"[Redis] Results published for commit: {commit_sha}")
                except redis.RedisError as error:
                    print(f"[Redis] Failed to publish results for commit {commit_sha}: {error}")


if __name__ == "__main__":
    main()
