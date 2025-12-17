from fastapi import FastAPI
from .schemas import ParseReq, ParseOut
from .portion_db import init_db, get_all_rows
from .pipeline import parse_text

app = FastAPI(title="NutrixIo Backend (stateless)")

@app.on_event("startup")
def startup():
    init_db()

@app.get("/health")
def health():
    return {"ok": True}

@app.get("/meta/portion-table")
def portion_table():
    return {"rows": get_all_rows()}

@app.post("/ai/parse", response_model=ParseOut)
async def ai_parse(req: ParseReq):
    return await parse_text(req.text)
