from .portion_db import conn
from .schemas import Portion

# Маппинг по словам — полный (можно расширять, но уже норм)
def detect_category(raw: str) -> str:
    s = raw.lower()

    # Мясо/птица/рыба
    if any(x in s for x in ["куриц","грудк","бедр","индейк","говядин","свинин","котлет","стейк","шашлык"]):
        return "MEAT_PORTION"
    if any(x in s for x in ["лосос","тунец","рыб","треск","селед","кревет","морепродукт"]):
        return "FISH_PORTION"
    if any(x in s for x in ["колбас","сосиск","ветчин"]):
        return "SAUSAGE_PORTION"

    # Гарниры/крупы/паста/картофель
    if any(x in s for x in ["гречк","рис","овсянк","перловк","булгур","киноа","каша"]):
        return "GRAIN_COOKED"
    if any(x in s for x in ["макарон","паст","спагет","лапш"]):
        return "PASTA_COOKED"
    if any(x in s for x in ["картоф","пюре","фри"]):
        return "POTATO_SIDE"

    # Супы
    if any(x in s for x in ["суп","борщ","солянк","уха","рамен"]):
        return "SOUP_BOWL"

    # Салаты/овощи
    if "салат" in s:
        return "SALAD_BOWL"
    if any(x in s for x in ["огурц","помидор","капуст","морков","свекл","броккол","овощ"]):
        return "VEG_SIDE"

    # Фрукты/ягоды
    if any(x in s for x in ["банан","яблок","апельсин","мандарин","груша","фрукт"]):
        return "FRUIT_GENERIC"
    if any(x in s for x in ["ягод","черник","клубник","малина"]):
        return "BERRIES_BOWL"

    # Молочка
    if any(x in s for x in ["йогурт"]):
        return "YOGURT_CUP"
    if any(x in s for x in ["творог"]):
        return "COTTAGE_CHEESE"
    if any(x in s for x in ["сыр"]):
        return "CHEESE_PORTION"
    if any(x in s for x in ["молок","кефир","ряженк"]):
        return "MILK_GLASS"

    # Напитки
    if any(x in s for x in ["кофе","чай","вода","сок","кола","лимонад","напиток"]):
        return "DRINK"

    # Яйца
    if any(x in s for x in ["яйц"]):
        return "EGG"

    # Хлеб/выпечка/сладкое
    if any(x in s for x in ["хлеб","тост","батон","ломтик"]):
        return "BREAD_SLICE"
    if any(x in s for x in ["булоч","круассан","пирожок"]):
        return "BUN"
    if any(x in s for x in ["торт","печень","пирог","десерт"]):
        return "DESSERT"
    if any(x in s for x in ["шоколад","конфет"]):
        return "CHOCOLATE"

    # Фастфуд/смешанное
    if any(x in s for x in ["плов","лазан","паста болон","рагу","второе"]):
        return "MIXED_DISH"
    if any(x in s for x in ["пицц"]):
        return "PIZZA_SLICE"
    if any(x in s for x in ["бургер","гамбургер"]):
        return "BURGER"
    if any(x in s for x in ["шаурм","шаверм"]):
        return "SHAWARMA"
    if any(x in s for x in ["суши","ролл"]):
        return "SUSHI_SET"

    # масла/соусы/орехи/сахар
    if any(x in s for x in ["масло","оливк"]):
        return "OIL"
    if any(x in s for x in ["майонез"]):
        return "MAYO"
    if any(x in s for x in ["кетчуп"]):
        return "KETCHUP"
    if any(x in s for x in ["сметан"]):
        return "SOUR_CREAM"
    if any(x in s for x in ["мед"]):
        return "HONEY"
    if any(x in s for x in ["сахар"]):
        return "SUGAR"
    if any(x in s for x in ["орех"]):
        return "NUTS"

    return "GENERIC"

def item_key(raw: str) -> str:
    s = raw.lower()
    if "банан" in s: return "banana"
    if "яблок" in s: return "apple"
    if "апельсин" in s: return "orange"
    if "мандарин" in s: return "mandarin"
    if "груш" in s: return "pear"

    if "яйц" in s: return "egg"

    if "хлеб" in s: return "bread"
    if "тост" in s: return "toast"
    if "булоч" in s or "круассан" in s: return "bun"

    if "кофе" in s: return "coffee"
    if "чай" in s: return "tea"
    if "вода" in s: return "water"
    if "сок" in s: return "juice"

    if "молок" in s: return "milk"
    if "кефир" in s: return "kefir"
    if "йогурт" in s: return "yogurt"

    if "масло" in s: return "oil"
    if "сливоч" in s and "масло" in s: return "butter"
    if "майонез" in s: return "mayo"
    if "кетчуп" in s: return "ketchup"
    if "сметан" in s: return "sour_cream"
    if "мед" in s: return "honey"
    if "сахар" in s: return "sugar"
    if "орех" in s: return "nuts"

    if "пицц" in s: return "pizza_slice"
    if "бургер" in s: return "burger"
    if "шаурм" in s or "шаверм" in s: return "shawarma"

    return "unknown"

def lookup_grams(scope: str, key: str, unit: str) -> float | None:
    c = conn()
    cur = c.cursor()
    cur.execute("""SELECT grams FROM portion_defaults WHERE scope=? AND key=? AND unit=?""", (scope, key, unit))
    row = cur.fetchone()
    c.close()
    return float(row["grams"]) if row else None

def get_portion(raw: str, qty: float | None, unit: str | None) -> Portion:
    qty_val = qty if qty and qty > 0 else 1.0
    unit_val = unit or "portion"

    key = item_key(raw)
    if key != "unknown":
        g = lookup_grams("item", key, unit_val)
        if g is not None:
            return Portion(grams=g * qty_val, reason="item_default")

    cat = detect_category(raw)
    g = lookup_grams("category", cat, unit_val)
    if g is not None:
        return Portion(grams=g * qty_val, reason=f"category_default:{cat}")

    g = lookup_grams("category", "GENERIC", unit_val)
    if g is not None:
        return Portion(grams=g * qty_val, reason="fallback_generic")

    return Portion(grams=220.0 * qty_val, reason="fallback_hardcoded")
