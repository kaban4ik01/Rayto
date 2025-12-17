import httpx
from typing import List

from .schemas import ParseOut, Nutr, ItemOut, Candidate
from .clients_off import search_off
from .clients_fdc import search_fdc, get_fdc_details
from .scoring import score_candidate
from .portion_engine import get_portion
from .llm import llm_split, llm_choose, llm_query

# =========================
# NUTRIENTS HELPERS
# =========================

def off_nutrients(c: Candidate) -> Nutr:
    n = (c.extra or {}).get("nutriments") or {}
    return Nutr(
        kcal=float(n.get("energy-kcal_100g") or 0),
        p=float(n.get("proteins_100g") or 0),
        f=float(n.get("fat_100g") or 0),
        c=float(n.get("carbohydrates_100g") or 0),
    )

def fdc_nutrients(details: dict) -> Nutr:
    kcal = p = f = c = 0.0
    for x in (details.get("foodNutrients") or []):
        nutr = x.get("nutrient") or {}
        name = (nutr.get("name") or "").lower()
        unit = (nutr.get("unitName") or "").upper()
        val = x.get("amount")
        if val is None:
            continue
        if "energy" in name and unit == "KCAL":
            kcal = float(val)
        elif "protein" in name:
            p = float(val)
        elif "total lipid" in name:
            f = float(val)
        elif "carbohydrate" in name:
            c = float(val)
    return Nutr(kcal=kcal, p=p, f=f, c=c)

def scale(per100: Nutr, grams: float) -> Nutr:
    k = grams / 100.0
    return Nutr(
        kcal=per100.kcal * k,
        p=per100.p * k,
        f=per100.f * k,
        c=per100.c * k,
    )

# =========================
# MAIN PIPELINE
# =========================

async def parse_text(text: str) -> ParseOut:
    draft = llm_split(text)

    out_items: List[ItemOut] = []
    total = Nutr()

    for it in draft.items:
        raw = it.name.strip()
        if not raw:
            continue

        # LLM QUERY REWRITE
        query = llm_query(raw) or raw

        # 1) SEARCH CANDIDATES
        candidates: List[Candidate] = []
        try:
            candidates += await search_off(query, limit=10)
        except Exception:
            pass
        try:
            candidates += await search_fdc(query, limit=12)
        except Exception:
            pass

        if not candidates:
            continue

        # 2) SCORING
        scored = [(score_candidate(raw, query, c), c) for c in candidates]
        scored.sort(key=lambda x: x[0], reverse=True)

        top = [c for _, c in scored[:5]]
        top1 = scored[0][0]
        top2 = scored[1][0] if len(scored) > 1 else 0.0

        chosen = top[0]
        confidence = float(top1)

        # 3) LLM CHOOSE IF UNCERTAIN
        if top1 < 0.75 or (top1 - top2) < 0.12:
            payload = [{"id": f"{c.source}:{c.id}", "name": c.name} for c in top]
            pick = llm_choose(raw, payload)
            chosen_id = pick.get("chosenId")
            confidence = float(pick.get("confidence") or confidence)
            for c in top:
                if chosen_id in (c.id, f"{c.source}:{c.id}"):
                    chosen = c
                    break

        # 4) GET NUTRIENTS (с защитой от таймаутов FDC)
        per100 = None

        if chosen.source == "OFF":
            per100 = off_nutrients(chosen)
        else:
            try:
                details = await get_fdc_details(chosen.id)
                per100 = fdc_nutrients(details)
            except httpx.ReadTimeout:
                # ✅ Фоллбек: попробуем OFF из top (если есть), чтобы не терять item
                off_alt = next((c for c in top if c.source == "OFF"), None)
                if off_alt:
                    chosen = off_alt
                    per100 = off_nutrients(off_alt)
                else:
                    # иначе просто пропускаем item (вместо 500)
                    continue
            except Exception:
                # любая другая ошибка FDC — тоже не валим весь запрос
                off_alt = next((c for c in top if c.source == "OFF"), None)
                if off_alt:
                    chosen = off_alt
                    per100 = off_nutrients(off_alt)
                else:
                    continue

        if per100 is None:
            continue

        # 5) PORTION
        portion = get_portion(raw, it.qty, it.unit)

        # 6) TOTALS
        totals = scale(per100, portion.grams)

        out_items.append(
            ItemOut(
                raw=raw,
                chosen={
                    "source": chosen.source,
                    "id": chosen.id,
                    "name": chosen.name,
                },
                portion=portion,
                per100g=per100,
                totals=totals,
                confidence=confidence,
            )
        )

        total.kcal += totals.kcal
        total.p += totals.p
        total.f += totals.f
        total.c += totals.c

    return ParseOut(items=out_items, mealTotals=total)
