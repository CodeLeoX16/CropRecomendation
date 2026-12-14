import os
import pickle
from contextlib import asynccontextmanager
from typing import Any, Dict

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split

ml_models: Dict[str, Any] = {}

# Comprehensive Cultivation & Harvesting Guide for all 22 crops
CROP_GUIDES: Dict[str, Dict[str, str]] = {
    "rice": {
        "season": "Kharif (June–November)",
        "duration": "120–150 days",
        "water": "High (keep field flooded 2–5 cm during vegetative stage)",
        "fertilizer": "Apply NPK (120:60:40 kg/ha); split Nitrogen into 3 doses.",
        "harvesting": "Harvest when 80–85% of grains turn golden yellow and moisture is ~20%. Cut close to ground and dry before threshing."
    },
    "maize": {
        "season": "Kharif & Rabi",
        "duration": "90–110 days",
        "water": "Moderate (critical stages: knee-high, tasseling, and silking)",
        "fertilizer": "Apply NPK (120:60:40 kg/ha) + Zinc Sulphate (25 kg/ha).",
        "harvesting": "Harvest when husks turn dry and pale brown, and grains feel hard with a black layer at the base."
    },
    "chickpea": {
        "season": "Rabi (October–March)",
        "duration": "100–120 days",
        "water": "Low (1–2 irrigations at branching and pod formation)",
        "fertilizer": "Apply NPK (20:40:20 kg/ha) as basal dose.",
        "harvesting": "Harvest when leaves turn reddish-brown and start shedding, and pods become brittle."
    },
    "kidneybeans": {
        "season": "Kharif / Spring",
        "duration": "90–120 days",
        "water": "Moderate (avoid waterlogging; irrigate during flowering)",
        "fertilizer": "Apply NPK (25:50:25 kg/ha) + organic compost.",
        "harvesting": "Harvest dry pods when they turn yellow-brown before they shatter."
    },
    "pigeonpeas": {
        "season": "Kharif (June–December)",
        "duration": "150–180 days",
        "water": "Low to Moderate (drought-tolerant once established)",
        "fertilizer": "Apply NPK (25:50:25 kg/ha) at sowing.",
        "harvesting": "Harvest when 75–80% of pods turn brown and dry. Cut plants and sun-dry for 4–5 days."
    },
    "mothbeans": {
        "season": "Kharif (July–October)",
        "duration": "75–90 days",
        "water": "Very Low (highly drought-resistant)",
        "fertilizer": "Apply NPK (15:30:15 kg/ha) at sowing.",
        "harvesting": "Harvest when pods turn brown and dry; uproot or cut plants in early morning to prevent shattering."
    },
    "mungbean": {
        "season": "Kharif & Summer",
        "duration": "60–70 days",
        "water": "Low to Moderate (irrigate at flowering and pod filling)",
        "fertilizer": "Apply NPK (20:40:20 kg/ha) as basal application.",
        "harvesting": "Pick mature black/brown pods in 2–3 pickings when 80% of pods mature."
    },
    "blackgram": {
        "season": "Kharif & Rabi",
        "duration": "70–85 days",
        "water": "Low to Moderate (avoid standing water)",
        "fertilizer": "Apply NPK (20:40:20 kg/ha) + Sulphur (20 kg/ha).",
        "harvesting": "Harvest when 70–80% of pods turn black and dry."
    },
    "lentil": {
        "season": "Rabi (October–March)",
        "duration": "110–130 days",
        "water": "Low (1–2 light irrigations)",
        "fertilizer": "Apply NPK (20:40:20 kg/ha) at sowing.",
        "harvesting": "Harvest when lower pods turn brown and seeds rattle inside, before plants completely dry out."
    },
    "pomegranate": {
        "season": "Perennial (Main harvest: Feb–Mar & Aug–Sep)",
        "duration": "Fruiting starts in 2–3 years; 150–180 days post-flowering",
        "water": "Moderate (drip irrigation recommended; avoid irregular watering)",
        "fertilizer": "Apply FYM (20 kg/plant) + NPK (600:200:200 g/plant/year).",
        "harvesting": "Harvest when fruits develop deep red/yellow skin, make a metallic sound when tapped, and calyx turns inward."
    },
    "banana": {
        "season": "Year-round (Planting: Feb–Mar or Jun–Jul)",
        "duration": "11–14 months",
        "water": "High (frequent irrigation every 4–7 days)",
        "fertilizer": "Apply NPK (200:60:250 g/plant) in split doses.",
        "harvesting": "Harvest when fruit fingers become plump, angles disappear, and top leaves start drying (75–80% maturity)."
    },
    "mango": {
        "season": "Perennial (Harvest: April–July)",
        "duration": "100–120 days after flowering",
        "water": "Moderate (withhold water 2 months before flowering; irrigate during fruit development)",
        "fertilizer": "Apply NPK (1000:500:1000 g/tree/year for mature trees).",
        "harvesting": "Harvest when shoulders outgrow the stem end, skin color lightens, and a few ripe fruits drop naturally."
    },
    "grapes": {
        "season": "Perennial (Harvest: Feb–April)",
        "duration": "120–140 days after pruning",
        "water": "Moderate (drip irrigation; stop 10 days before harvest to boost sweetness)",
        "fertilizer": "Apply NPK (500:300:600 kg/ha/year) based on pruning.",
        "harvesting": "Harvest when berries reach full color, become soft, and TSS (sugar) reaches 18–20° Brix."
    },
    "watermelon": {
        "season": "Summer / Zaid (Feb–May)",
        "duration": "80–95 days",
        "water": "Moderate (reduce watering near ripening for sweeter fruit)",
        "fertilizer": "Apply NPK (100:50:50 kg/ha).",
        "harvesting": "Harvest when the tendril nearest the fruit dries up, ground spot turns creamy yellow, and tapping gives a dull thud."
    },
    "muskmelon": {
        "season": "Summer / Zaid (Feb–May)",
        "duration": "75–90 days",
        "water": "Moderate (keep soil moist until fruit sets, then reduce)",
        "fertilizer": "Apply NPK (100:60:60 kg/ha).",
        "harvesting": "Harvest at 'full-slip' stage when the fruit easily separates from the vine with gentle pressure and emits a sweet aroma."
    },
    "apple": {
        "season": "Temperate Perennial (Harvest: Aug–Oct)",
        "duration": "130–160 days after full bloom",
        "water": "Moderate (critical during fruit set and sizing)",
        "fertilizer": "Apply NPK (700:350:700 g/mature tree).",
        "harvesting": "Harvest when background green turns yellowish, seeds turn brown, and fruit twists off easily with stalk intact."
    },
    "orange": {
        "season": "Perennial (Harvest: Nov–Feb)",
        "duration": "240–270 days after flowering",
        "water": "Moderate (avoid water stress during flowering and fruit set)",
        "fertilizer": "Apply NPK (600:200:300 g/tree/year) + micronutrients.",
        "harvesting": "Harvest when skin turns bright orange and juice/sugar-acid ratio reaches optimal sweetness."
    },
    "papaya": {
        "season": "Year-round",
        "duration": "9–11 months to first harvest",
        "water": "Moderate (strictly avoid waterlogging at root zone)",
        "fertilizer": "Apply NPK (250:250:500 g/plant/year) in 4 split doses.",
        "harvesting": "Harvest when skin shows streaks of yellow at the blossom end and latex becomes watery instead of milky."
    },
    "coconut": {
        "season": "Perennial (Year-round harvest every 45–60 days)",
        "duration": "11–12 months from pollination to mature nut",
        "water": "High (irrigate regularly in dry months)",
        "fertilizer": "Apply NPK (500:320:1200 g/palm/year) + organic manure.",
        "harvesting": "Harvest tender nuts at 7 months for water, or mature brown nuts at 11–12 months for copra and oil."
    },
    "cotton": {
        "season": "Kharif (May–December)",
        "duration": "150–180 days",
        "water": "Moderate (critical at flowering and boll development)",
        "fertilizer": "Apply NPK (100:50:50 kg/ha).",
        "harvesting": "Pick fully burst, fluffy dry bolls in 3–4 pickings during dry sunny weather."
    },
    "jute": {
        "season": "Kharif (March–August)",
        "duration": "100–120 days",
        "water": "High (requires warm humid climate and clean water for retting)",
        "fertilizer": "Apply NPK (60:30:30 kg/ha).",
        "harvesting": "Harvest at small pod stage (100–120 days) for best fiber quality; bundle and submerge in water (retting) for 10–15 days."
    },
    "coffee": {
        "season": "Perennial (Harvest: Nov–Feb)",
        "duration": "240–270 days after blossom showers",
        "water": "Moderate (needs blossom showers in March–April)",
        "fertilizer": "Apply NPK (120:90:120 kg/ha/year) in 3 splits.",
        "harvesting": "Hand-pick only bright red ripe berries ('fly picking' followed by main picking) for highest bean quality."
    }
}

def _build_model_from_csv(base_dir: str):
    csv_candidates = [
        os.path.join(base_dir, "Crop_recommendation.csv"),
        os.path.join(base_dir, "..", "dataset", "Crop_recommendation.csv"),
    ]
    for csv_path in csv_candidates:
        if os.path.exists(csv_path):
            df = pd.read_csv(csv_path)
            X = df[["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]]
            y = df["label"]
            X_train, _, y_train, _ = train_test_split(X, y, test_size=0.2, random_state=42)
            model = RandomForestClassifier(n_estimators=100, random_state=42)
            model.fit(X_train, y_train)
            out_path = os.path.join(base_dir, "model.pkl")
            try:
                with open(out_path, "wb") as f:
                    pickle.dump(model, f)
            except Exception as e:
                print(f"Could not cache model.pkl: {e}")
            print(f"Trained model from dataset: {csv_path}")
            return model
    return None

@asynccontextmanager
async def lifespan(app: FastAPI):
    base_dir = os.path.dirname(__file__)
    model_paths = [
        os.path.join(base_dir, "model.pkl"),
        os.path.join(base_dir, "RF.pkl"),
        os.path.join(base_dir, "RandomForest.pkl"),
    ]
    loaded_model = None
    for path in model_paths:
        if os.path.exists(path):
            try:
                with open(path, "rb") as f:
                    loaded_model = pickle.load(f)
                print(f"Loaded model successfully from: {path}")
                break
            except Exception as e:
                print(f"Error loading {path}: {e}")

    if loaded_model is None:
        loaded_model = _build_model_from_csv(base_dir)

    ml_models["crop_model"] = loaded_model
    yield
    ml_models.clear()

app = FastAPI(title="HarvestIQ - Multilingual Voice Crop Advisor API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class CropInput(BaseModel):
    nitrogen: float = Field(..., ge=0, le=300)
    phosphorus: float = Field(..., ge=0, le=300)
    potassium: float = Field(..., ge=0, le=300)
    temperature: float = Field(..., ge=-10, le=60)
    humidity: float = Field(..., ge=0, le=100)
    ph: float = Field(..., ge=0, le=14)
    rainfall: float = Field(..., ge=0, le=1000)

class CropPredictionResponse(BaseModel):
    crop: str
    confidence: float
    status: str
    guide: Dict[str, str]

@app.get("/", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "message": "HarvestIQ Backend API is running.",
        "model_loaded": ml_models.get("crop_model") is not None
    }

@app.get("/api/options", tags=["Options"])
def get_options():
    return {
        "status": "success",
        "crops": sorted(CROP_GUIDES.keys())
    }

@app.post("/predict", response_model=CropPredictionResponse, status_code=status.HTTP_200_OK)
def predict_crop(data: CropInput):
    model = ml_models.get("crop_model")
    if model is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model is not loaded and Crop_recommendation.csv was not found."
        )

    features = np.array([[
        data.nitrogen, data.phosphorus, data.potassium,
        data.temperature, data.humidity, data.ph, data.rainfall
    ]])

    prediction = str(model.predict(features)[0]).strip().lower()

    if hasattr(model, "predict_proba"):
        probabilities = model.predict_proba(features)[0]
        confidence = round(float(np.max(probabilities) * 100), 2)
    else:
        confidence = 100.0

    guide = CROP_GUIDES.get(prediction, {
        "season": "Seasonal",
        "duration": "90–120 days",
        "water": "Moderate irrigation based on soil moisture",
        "fertilizer": "Balanced NPK based on local soil test",
        "harvesting": "Harvest at physiological maturity during dry weather."
    })

    return CropPredictionResponse(
        crop=prediction.capitalize(),
        confidence=confidence,
        status="success",
        guide=guide
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=True)
