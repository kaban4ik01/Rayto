from pydantic import BaseModel, Field
from typing import Optional, Literal, List, Dict, Any

Unit = Literal["g","ml","piece","cup","tsp","tbsp","slice","portion", None]

class ParseReq(BaseModel):
    text: str = Field(min_length=1, max_length=4000)

class DraftItem(BaseModel):
    name: str
    qty: Optional[float] = None
    unit: Unit = None

class Draft(BaseModel):
    items: List[DraftItem]

class Candidate(BaseModel):
    source: Literal["OFF","FDC"]
    id: str
    name: str
    extra: Dict[str, Any] = {}

class Nutr(BaseModel):
    kcal: float = 0
    p: float = 0
    f: float = 0
    c: float = 0

class Portion(BaseModel):
    grams: float
    reason: str

class ItemOut(BaseModel):
    raw: str
    chosen: Dict[str, Any]
    portion: Portion
    per100g: Nutr
    totals: Nutr
    confidence: float

class ParseOut(BaseModel):
    items: List[ItemOut]
    mealTotals: Nutr
