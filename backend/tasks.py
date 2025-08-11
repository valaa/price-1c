from .celery_app import celery_app
from .sales import scan_sales_directory
import asyncio

@celery_app.task(name="backend.tasks.scan_sales_task")
def scan_sales_task():
    async def run():
        await scan_sales_directory(force=False)
    asyncio.get_event_loop().run_until_complete(run())