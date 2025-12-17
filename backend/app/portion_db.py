import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "portion.db"

def conn():
    c = sqlite3.connect(DB_PATH)
    c.row_factory = sqlite3.Row
    return c

def init_db():
    c = conn()
    cur = c.cursor()
    cur.execute("""
    CREATE TABLE IF NOT EXISTS portion_defaults (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      scope TEXT NOT NULL,   -- 'category' or 'item'
      key TEXT NOT NULL,
      unit TEXT NOT NULL,
      grams REAL NOT NULL,
      UNIQUE(scope, key, unit)
    );
    """)
    c.commit()
    seed(c)
    c.close()

def seed(c: sqlite3.Connection):
    cur = c.cursor()

    # =========================
    # CATEGORY DEFAULTS (полная таблица)
    # =========================
    cat_rows = [
        # базовые
        ("category","GENERIC","portion",220),
        ("category","GENERIC","piece",100),
        ("category","GENERIC","cup",200),
        ("category","GENERIC","tbsp",15),
        ("category","GENERIC","tsp",5),
        ("category","GENERIC","slice",30),

        # мясо/рыба/птица
        ("category","MEAT_PORTION","portion",160),
        ("category","FISH_PORTION","portion",170),
        ("category","SAUSAGE_PORTION","portion",120),

        # гарниры / крупы
        ("category","GRAIN_COOKED","portion",180),
        ("category","PASTA_COOKED","portion",200),
        ("category","POTATO_SIDE","portion",220),

        # супы/жидкое
        ("category","SOUP_BOWL","portion",350),

        # овощи/салаты
        ("category","SALAD_BOWL","portion",250),
        ("category","VEG_SIDE","portion",180),

        # фрукты
        ("category","FRUIT_GENERIC","piece",150),
        ("category","BERRIES_BOWL","portion",150),

        # молочка
        ("category","YOGURT_CUP","portion",125),
        ("category","COTTAGE_CHEESE","portion",180),
        ("category","CHEESE_PORTION","portion",40),
        ("category","MILK_GLASS","cup",250),

        # напитки
        ("category","DRINK","cup",250),

        # сладкое/выпечка
        ("category","DESSERT","portion",120),
        ("category","CHOCOLATE","portion",30),

        # фастфуд/смешанные блюда
        ("category","MIXED_DISH","portion",300),
        ("category","PIZZA_SLICE","slice",140),
        ("category","BURGER","piece",250),
        ("category","SHAWARMA","piece",350),
        ("category","SUSHI_SET","portion",250),

        # яйца
        ("category","EGG","piece",55),

        # хлеб/булки
        ("category","BREAD_SLICE","slice",30),
        ("category","BUN","piece",70),

        # масла/соусы
        ("category","OIL","tbsp",14),
        ("category","MAYO","tbsp",15),
        ("category","KETCHUP","tbsp",17),
        ("category","SOUR_CREAM","tbsp",20),
        ("category","HONEY","tbsp",21),
        ("category","SUGAR","tsp",4),
        ("category","NUTS","portion",30),

        # алкоголь (на всякий)
        ("category","ALCOHOL","cup",150),
    ]

    # =========================
    # ITEM-SPECIFIC DEFAULTS (частые штуки)
    # =========================
    item_rows = [
        ("item","banana","piece",120),
        ("item","apple","piece",180),
        ("item","orange","piece",160),
        ("item","mandarin","piece",80),
        ("item","pear","piece",170),

        ("item","egg","piece",55),

        ("item","bread","slice",30),
        ("item","toast","slice",28),
        ("item","bun","piece",70),

        ("item","coffee","cup",250),
        ("item","tea","cup",250),
        ("item","water","cup",250),
        ("item","juice","cup",250),

        ("item","milk","cup",250),
        ("item","kefir","cup",250),
        ("item","yogurt","portion",125),

        ("item","oil","tbsp",14),
        ("item","butter","tbsp",14),
        ("item","mayo","tbsp",15),
        ("item","ketchup","tbsp",17),
        ("item","sour_cream","tbsp",20),
        ("item","honey","tbsp",21),
        ("item","sugar","tsp",4),
        ("item","nuts","portion",30),

        ("item","pizza_slice","slice",140),
        ("item","burger","piece",250),
        ("item","shawarma","piece",350),
    ]

    for r in cat_rows + item_rows:
        cur.execute("""INSERT OR IGNORE INTO portion_defaults(scope,key,unit,grams)
                       VALUES (?,?,?,?)""", r)

    c.commit()

def get_all_rows():
    c = conn()
    cur = c.cursor()
    cur.execute("SELECT scope,key,unit,grams FROM portion_defaults ORDER BY scope,key,unit;")
    rows = [dict(r) for r in cur.fetchall()]
    c.close()
    return rows
