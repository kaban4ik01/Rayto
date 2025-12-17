from dotenv import load_dotenv
import os

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()
FDC_API_KEY = os.getenv("FDC_API_KEY", "").strip()

OFF_BASE = "https://world.openfoodfacts.org"
FDC_BASE = "https://api.nal.usda.gov/fdc/v1"
