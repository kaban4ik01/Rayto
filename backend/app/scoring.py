import re
from rapidfuzz import fuzz
from .schemas import Candidate

def norm(s: str) -> str:
    s = s.lower().strip()
    s = re.sub(r"[^\w\s-]+", " ", s)
    s = re.sub(r"\s+", " ", s)
    return s

def attribute_penalty(raw_item: str, cand_name: str) -> float:
    raw = norm(raw_item)
    name = norm(cand_name)
    pen = 0.0

    # без сахара
    if "без сах" in raw or "no sugar" in raw:
        if "sugar" in name or "sweet" in name or "sweetened" in name:
            pen += 0.30

    # если это фрукт — чуть штрафуем "chips/dried/candy" если не просили
    fruit_ru = any(x in raw for x in ["банан","яблок","апельсин","мандарин","груша"])
    if fruit_ru and not any(x in raw for x in ["суш", "dried", "chips", "чипс"]):
        if any(x in name for x in ["chips","dried","candy","powder"]):
            pen += 0.15

    return pen

def dtype_bonus(c: Candidate) -> float:
    # хотим "обычные" продукты, а не branded
    if c.source == "FDC":
        dt = str((c.extra or {}).get("dataType") or "").lower()
        if "foundation" in dt: return 0.20
        if "sr legacy" in dt: return 0.17
        if "survey" in dt: return 0.10
        if "branded" in dt: return 0.00
    if c.source == "OFF":
        # OFF часто branded, но нутриенты бывают
        return 0.08
    return 0.0

def quality_bonus(c: Candidate) -> float:
    if c.source == "OFF":
        nutr = (c.extra or {}).get("nutriments") or {}
        if nutr.get("energy-kcal_100g") is not None:
            return 0.12
    return 0.0

def score_candidate(raw_item: str, query_core: str, c: Candidate) -> float:
    q = norm(query_core)
    name = norm(c.name)

    sim = fuzz.token_set_ratio(q, name) / 100.0
    score = 0.78 * sim + dtype_bonus(c) + quality_bonus(c) - attribute_penalty(raw_item, c.name)
    return max(0.0, min(1.0, score))
