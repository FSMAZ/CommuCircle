from __future__ import annotations

import asyncio
import time
import uuid
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from typing import Any


JobFn = Callable[[], Awaitable[Any]]


@dataclass
class Job:
    id: str
    kind: str
    created_at: float = field(default_factory=time.time)
    status: str = "queued"
    result: Any = None
    error: str | None = None


class AIJobQueue:
    """
    Lightweight async queue so AI work never blocks request handlers.
    Lab-scale stand-in for Redis/RQ/Celery.
    """

    def __init__(self, workers: int = 2) -> None:
        self._q: asyncio.Queue[tuple[Job, JobFn]] = asyncio.Queue()
        self._jobs: dict[str, Job] = {}
        self._workers = workers
        self._tasks: list[asyncio.Task] = []
        self._started = False

    async def start(self) -> None:
        if self._started:
            return
        self._started = True
        for _ in range(self._workers):
            self._tasks.append(asyncio.create_task(self._worker()))

    async def stop(self) -> None:
        for t in self._tasks:
            t.cancel()
        self._tasks.clear()
        self._started = False

    async def enqueue(self, kind: str, fn: JobFn) -> Job:
        job = Job(id=f"job_{uuid.uuid4().hex[:10]}", kind=kind)
        self._jobs[job.id] = job
        await self._q.put((job, fn))
        return job

    def get(self, job_id: str) -> Job | None:
        return self._jobs.get(job_id)

    async def _worker(self) -> None:
        while True:
            job, fn = await self._q.get()
            job.status = "running"
            try:
                job.result = await fn()
                job.status = "done"
            except Exception as e:
                job.error = str(e)
                job.status = "error"
            finally:
                self._q.task_done()


ai_queue = AIJobQueue()
