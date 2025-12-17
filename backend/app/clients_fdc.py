import asyncio
import httpx
from typing import List, Dict, Any

from .schemas import Candidate
from .config import FDC_BASE, FDC_API_KEY

# FDC иногда очень медленный, особенно /food/{id}
TIMEOUT = httpx.Timeout(connect=10.0, read=45.0, write=10.0, pool=10.0)

async def _post_json(url: str, params: dict, body: dict) -> dict:
    last_err = None
    for attempt in range(3):
        try:
            async with httpx.AsyncClient(timeout=TIMEOUT) as client:
                r = await client.post(url, params=params, json=body)
                r.raise_for_status()
                return r.json()
        except (httpx.ReadTimeout, httpx.ConnectTimeout, httpx.RemoteProtocolError) as e:
            last_err = e
            await asyncio.sleep(0.25 * (attempt + 1))  # 0.25s, 0.5s, 0.75s
    raise httpx.ReadTimeout(f"FDC POST timeout after retries: {last_err}")

async def _get_json(url: str, params: dict) -> dict:
    last_err = None
    for attempt in range(3):
        try:
            async with httpx.AsyncClient(timeout=TIMEOUT) as client:
                r = await client.get(url, params=params)
                r.raise_for_status()
                return r.json()
        except (httpx.ReadTimeout, httpx.ConnectTimeout, httpx.RemoteProtocolError) as e:
            last_err = e
            await asyncio.sleep(0.25 * (attempt + 1))
    raise httpx.ReadTimeout(f"FDC GET timeout after retries: {last_err}")

async def search_fdc(query: str, limit: int = 12) -> List[Candidate]:
    if not FDC_API_KEY:
        return []

    url = f"{FDC_BASE}/foods/search"
    params = {"api_key": FDC_API_KEY}
    body = {"query": query, "pageSize": limit}

    data = await _post_json(url, params=params, body=body)

    out: List[Candidate] = []
    for f in (data.get("foods") or []):
        out.append(
            Candidate(
                source="FDC",
                id=str(f.get("fdcId")),
                name=f.get("description") or "",
                extra={
                    "dataType": f.get("dataType"),
                    "foodCategory": f.get("foodCategory"),
                    "score": f.get("score"),
                },
            )
        )
    return out

async def get_fdc_details(fdc_id: str) -> Dict[str, Any]:
    if not FDC_API_KEY:
        return {}

    url = f"{FDC_BASE}/food/{fdc_id}"
    params = {"api_key": FDC_API_KEY}

    return await _get_json(url, params=params)
