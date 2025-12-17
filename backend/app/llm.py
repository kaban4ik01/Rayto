import json
from typing import Any, Dict, List

from groq import Groq

from .config import GROQ_API_KEY
from .schemas import Draft

# =========================
# SPLIT TEXT → ITEMS
# =========================

SYSTEM_SPLIT = """Ты парсер питания. Верни ТОЛЬКО валидный JSON без текста вокруг.

Схема:
{
  "items": [
    { "name": string, "qty": number|null, "unit": "g"|"ml"|"piece"|"cup"|"tsp"|"tbsp"|"slice"|"portion"|null }
  ]
}

Правила:
- Разделяй на отдельные позиции еды/напитков.
- НЕ считай калории и БЖУ.
- НЕ придумывай граммы.
- Если количество не указано: qty=null.
- Если единица не указана: unit=null.
- Сохраняй модификаторы в name (жареная, без сахара и т.п.).
"""

# =========================
# QUERY REWRITE (RU → EN)
# =========================

SYSTEM_QUERY = """Ты переводишь и нормализуешь запись еды для ПОИСКА в базе продуктов.

Верни ТОЛЬКО одну строку на английском, без кавычек и пояснений.

Правила:
- переводи на английский
- оставляй продукт и способ приготовления (fried / boiled / baked / raw)
- если указано "без сахара" — добавь "no sugar"
- НЕ добавляй граммы и числа
- НЕ добавляй бренды
- НЕ добавляй лишние слова
"""

# =========================
# CHOOSE BEST CANDIDATE
# =========================

SYSTEM_CHOOSE = """Ты выбираешь самый подходящий продукт из списка кандидатов.

Верни ТОЛЬКО JSON:
{ "chosenId": string, "confidence": number, "reason": string }

Правила:
- chosenId должен совпадать с одним из id в списке
- confidence от 0 до 1
- если указано "без сахара" — избегай sweetened/sugar
"""

# =========================
# INTERNAL
# =========================

def _client() -> Groq:
    if not GROQ_API_KEY:
        raise RuntimeError("GROQ_API_KEY not set")
    return Groq(api_key=GROQ_API_KEY)

def _extract_json_obj(s: str) -> Dict[str, Any]:
    """
    LLM иногда добавляет мусор вокруг JSON.
    Достаём подстроку от первой { до последней } и парсим.
    """
    a = s.find("{")
    b = s.rfind("}")
    if a == -1 or b == -1 or b <= a:
        raise ValueError(f"No JSON found in LLM response: {s[:200]}")
    chunk = s[a : b + 1]
    return json.loads(chunk)

# =========================
# UNIT NORMALIZATION
# =========================

UNIT_MAP = {
    # grams
    "г": "g",
    "гр": "g",
    "грамм": "g",
    "грамма": "g",
    "граммов": "g",
    "g": "g",

    # milliliters
    "мл": "ml",
    "миллилитр": "ml",
    "миллилитра": "ml",
    "миллилитров": "ml",
    "ml": "ml",

    # pieces
    "шт": "piece",
    "штука": "piece",
    "штуки": "piece",
    "штук": "piece",
    "piece": "piece",

    # cups
    "стакан": "cup",
    "стакана": "cup",
    "стаканов": "cup",
    "cup": "cup",

    # teaspoons / tablespoons
    "чл": "tsp",
    "ч л": "tsp",
    "ч.л": "tsp",
    "чайная ложка": "tsp",
    "чайные ложки": "tsp",
    "tsp": "tsp",

    "стл": "tbsp",
    "ст л": "tbsp",
    "ст.л": "tbsp",
    "столовая ложка": "tbsp",
    "столовые ложки": "tbsp",
    "tbsp": "tbsp",

    # slices / portions
    "ломтик": "slice",
    "кусок": "slice",
    "slice": "slice",

    "порция": "portion",
    "portion": "portion",
}

def _norm_unit(u: Any) -> Any:
    if u is None:
        return None
    s = str(u).strip().lower()
    s = s.replace(".", "")
    s = " ".join(s.split())
    return UNIT_MAP.get(s, s)

def _normalize_split_payload(data: Dict[str, Any]) -> Dict[str, Any]:
    items = data.get("items") or []
    norm_items = []
    for it in items:
        if not isinstance(it, dict):
            continue
        name = str(it.get("name") or "").strip()
        if not name:
            continue

        qty = it.get("qty", None)
        try:
            qty = float(qty) if qty is not None else None
        except Exception:
            qty = None

        unit = _norm_unit(it.get("unit", None))
        if unit == "":
            unit = None

        norm_items.append({"name": name, "qty": qty, "unit": unit})

    data["items"] = norm_items
    return data

# =========================
# PUBLIC FUNCTIONS
# =========================

def llm_split(text: str) -> Draft:
    client = _client()
    resp = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[
            {"role": "system", "content": SYSTEM_SPLIT},
            {"role": "user", "content": text},
        ],
        temperature=0.1,
        max_tokens=700,
    )

    content = resp.choices[0].message.content or ""
    data = _extract_json_obj(content)          # ✅ парсим JSON
    data = _normalize_split_payload(data)      # ✅ нормализуем unit/qty
    return Draft(**data)                       # ✅ валидируем схемой

def llm_query(raw_ru: str) -> str:
    client = _client()
    resp = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[
            {"role": "system", "content": SYSTEM_QUERY},
            {"role": "user", "content": raw_ru},
        ],
        temperature=0.05,
        max_tokens=40,
    )
    return (resp.choices[0].message.content or "").strip()

def llm_choose(item_raw: str, candidates: List[dict]) -> dict:
    client = _client()
    lines = "\n".join([f"- {x['id']} | {x['name']}" for x in candidates])
    user = f"Позиция: {item_raw}\nКандидаты:\n{lines}"

    resp = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[
            {"role": "system", "content": SYSTEM_CHOOSE},
            {"role": "user", "content": user},
        ],
        temperature=0.1,
        max_tokens=250,
    )
    content = resp.choices[0].message.content or ""
    return _extract_json_obj(content)
