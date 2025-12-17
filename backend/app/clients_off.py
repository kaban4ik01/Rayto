import httpx
from typing import List
from .schemas import Candidate
from .config import OFF_BASE

async def search_off(query: str, limit: int = 10) -> List[Candidate]:
    url = f"{OFF_BASE}/api/v2/search"
    params = {
        "search_terms": query,
        "page_size": limit,
        "fields": "code,product_name,nutriments,categories_tags"
    }
    headers = {"User-Agent": "NutrixIo/1.0 (local dev)"}

    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.get(url, params=params, headers=headers)
        r.raise_for_status()
        data = r.json()

    out: List[Candidate] = []
    for p in (data.get("products") or []):
        out.append(Candidate(
            source="OFF",
            id=str(p.get("code") or ""),
            name=p.get("product_name") or "",
            extra={
                "nutriments": p.get("nutriments") or {},
                "categories_tags": p.get("categories_tags") or []
            }
        ))
    return out
