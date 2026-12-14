import difflib
import json
import os
import warnings
from typing import List, Optional

warnings.filterwarnings("ignore", message="X has feature names, but.*was fitted without feature names")
import joblib
import numpy as np
import pandas as pd
from dotenv import load_dotenv
from fastapi import FastAPI, File, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from report_analyzer import analyze_medical_report

try:
    from google import genai
    HAS_GENAI = True
except ImportError:
    genai = None
    HAS_GENAI = False

load_dotenv()
ENV_GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()

app = FastAPI(title="MedAccess Clinical AI & ML Engine v2")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_PATH = "model.pkl"
LABEL_ENCODER_PATH = "label_encoder.pkl"
SYMPTOMS_PATH = "symptoms.pkl"
METADATA_PATH = "disease_metadata.json"
BENCHMARK_PATH = "ml_benchmark.json"
RISK_MODEL_PATH = "risk_model.pkl"

model = None
label_encoder = None
risk_model = None
symptoms_list = None
disease_metadata = {"stats": {}, "diseases": {}}
ml_benchmark = {}


def _rebuild_disease_model_fast():
    from sklearn.linear_model import LogisticRegression
    from sklearn.preprocessing import LabelEncoder
    from train_model import generate_realistic_disease_data, all_symptoms
    X, y_raw = generate_realistic_disease_data(samples_per_disease=160)
    le = LabelEncoder()
    y = le.fit_transform(y_raw)
    clf = LogisticRegression(C=4.0, max_iter=500)
    clf.fit(X, y)
    joblib.dump(clf, MODEL_PATH, compress=3)
    joblib.dump(le, LABEL_ENCODER_PATH, compress=3)
    joblib.dump(all_symptoms, SYMPTOMS_PATH, compress=3)
    return clf, le, list(all_symptoms)


def load_resources():
    global model, label_encoder, risk_model, symptoms_list, disease_metadata, ml_benchmark

    if os.path.exists(METADATA_PATH):
        with open(METADATA_PATH, "r", encoding="utf-8") as f:
            disease_metadata = json.load(f)
    if os.path.exists(BENCHMARK_PATH):
        with open(BENCHMARK_PATH, "r", encoding="utf-8") as f:
            ml_benchmark = json.load(f)

    try:
        if os.path.exists(MODEL_PATH) and os.path.exists(SYMPTOMS_PATH):
            loaded_model = joblib.load(MODEL_PATH)
            loaded_syms = joblib.load(SYMPTOMS_PATH)
            loaded_le = joblib.load(LABEL_ENCODER_PATH) if os.path.exists(LABEL_ENCODER_PATH) else None
            # Verify unpickled estimators can actually run inference on this sklearn version
            _test_df = pd.DataFrame([np.zeros(len(loaded_syms), dtype=np.float32)], columns=loaded_syms)
            _ = loaded_model.predict_proba(_test_df)
            model, symptoms_list, label_encoder = loaded_model, loaded_syms, loaded_le
            print(f"Ensemble model and {len(symptoms_list)} symptoms loaded.")
        else:
            raise FileNotFoundError("Missing model artifacts")
    except Exception as e:
        print(f"[AI] Rebuilding disease classifier for current Python/sklearn runtime ({e})...")
        try:
            model, label_encoder, symptoms_list = _rebuild_disease_model_fast()
            print(f"[AI] Rebuilt disease classifier cleanly ({len(symptoms_list)} symptoms).")
        except Exception as inner_e:
            print(f"[AI] Disease model rebuild failed: {inner_e}")

    try:
        if os.path.exists(RISK_MODEL_PATH):
            loaded_risk = joblib.load(RISK_MODEL_PATH)
            _ = loaded_risk.predict(np.array([[34, 74, 118, 76, 98, 94, 6400, 0]], dtype=np.float32))
            risk_model = loaded_risk
            print("Risk stratification GBR model loaded.")
        else:
            raise FileNotFoundError("Missing risk_model.pkl")
    except Exception as e:
        print(f"[AI] Rebuilding risk model for current Python/sklearn runtime ({e})...")
        try:
            from train_model import train_risk_stratification_model
            train_risk_stratification_model()
            risk_model = joblib.load(RISK_MODEL_PATH)
            print("[AI] Rebuilt risk stratification GBR model cleanly.")
        except Exception as inner_e:
            print(f"[AI] Risk model using clinical fallback estimator: {inner_e}")
            risk_model = None


@app.on_event("startup")
async def startup_event():
    load_resources()


def generate_with_gemini(prompt: str, runtime_key: Optional[str] = None) -> Optional[str]:
    key = (runtime_key or "").strip() or ENV_GEMINI_API_KEY
    if not key or not HAS_GENAI:
        return None
    client = genai.Client(api_key=key)
    for model_name in ("gemini-2.5-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite"):
        try:
            resp = client.models.generate_content(model=model_name, contents=prompt)
            if resp and resp.text:
                return resp.text
        except Exception as e:
            print(f"[Gemini {model_name}] skip: {e}")
    return None


SYNONYMS = {
    "fever": ["high_fever", "mild_fever", "low_grade_fever", "cyclical_high_fever", "stepwise_high_fever", "sudden_high_fever"],
    "cough": ["dry_cough", "wet_cough", "continuous_cough", "chronic_cough", "mild_cough", "episodic_cough", "persistent_worsening_cough"],
    "stomach pain": ["upper_abdominal_pain", "burning_epigastric_pain", "abdominal_cramps", "cramping_abdominal_pain"],
    "headache": ["severe_headache", "morning_occipital_headache", "progressive_morning_headaches", "throbbing_unilateral_headache", "bilateral_band_headache", "mild_headache"],
    "tired": ["fatigue", "extreme_fatigue", "daytime_tiredness", "weakness"],
    "shortness of breath": ["shortness_of_breath", "sudden_shortness_of_breath", "progressive_shortness_of_breath", "shortness_of_breath_lying_down"],
    "chest pain": ["chest_pain", "crushing_chest_pain", "sharp_pleuritic_chest_pain", "pleuritic_chest_pain", "angina_on_exertion", "sharp_chest_pain_breathing"],
    "palpitations": ["palpitations", "irregular_heartbeat", "fast_heart_rate", "fluttering_in_chest"],
    "heart racing": ["fast_heart_rate", "rapid_heartbeat", "palpitations"],
    "dizzy": ["dizziness", "lightheadedness"],
    "body ache": ["muscle_ache", "body_aches", "widespread_musculoskeletal_pain"],
    "joint pain": ["joint_pain", "symmetric_joint_pain", "warm_swollen_joints", "joint_stiffness"],
    "tingling": ["tingling_in_hands_feet", "pain_burning_numbness_tingling", "tingling_foot"],
    "numbness": ["sudden_numbness", "numbness_weakness_in_limbs", "leg_numbness", "loss_of_sensation"],
    "back pain": ["lower_back_pain", "severe_flank_back_pain", "flank_pain"],
    "swelling": ["leg_ankle_swelling", "unilateral_leg_swelling", "swelling_in_legs", "joint_swelling"],
    "rash": ["skin_rash", "unilateral_dermatomal_blisters"],
    "jaundice": ["yellowing_of_skin_and_eyes", "dark_urine"],
    "facial pain": ["electric_shock_facial_pain", "unilateral_jaw_cheek_pain"],
    "light sensitivity": ["sensitivity_to_light"],
    "photophobia": ["sensitivity_to_light"],
    "sound sensitivity": ["sensitivity_to_sound"],
    "sweating": ["excessive_sweating", "cold_sweats", "night_sweats"],
    "nausea": ["nausea", "nausea_and_vomiting"],
}


class SymptomRequest(BaseModel):
    symptoms: List[str]
    gemini_api_key: Optional[str] = None


class RiskRequest(BaseModel):
    age: float = 34
    heart_rate: float = 74
    systolic_bp: float = 118
    diastolic_bp: float = 76
    spo2: float = 98
    glucose: float = 94
    daily_steps: float = 6400
    active_symptoms: int = 0


class MedicalInfoRequest(BaseModel):
    organ: str
    structure: Optional[str] = None
    nerve: Optional[str] = None
    disease: Optional[str] = None
    question: Optional[str] = None
    gemini_api_key: Optional[str] = None


class ChatRequest(BaseModel):
    message: str
    context: Optional[str] = None
    gemini_api_key: Optional[str] = None


@app.get("/")
def read_root():
    return {
        "status": "MedAccess Clinical AI & ML Engine v2 Running",
        "model_loaded": model is not None,
        "risk_model_loaded": risk_model is not None,
        "gemini_configured": bool(ENV_GEMINI_API_KEY),
        "genai_sdk": "google-genai" if HAS_GENAI else "missing",
        "stats": disease_metadata.get("stats", {}),
    }


@app.get("/benchmarks")
def get_benchmarks():
    return ml_benchmark


@app.get("/symptoms")
def list_symptoms():
    return {
        "symptoms": symptoms_list or [],
        "stats": disease_metadata.get("stats", {}),
    }


@app.post("/risk-score")
def compute_risk_score(req: RiskRequest):
    """Real ML Multi-Output Gradient Boosting Risk Stratification."""
    features = np.array([[
        req.age, req.heart_rate, req.systolic_bp, req.diastolic_bp,
        req.spo2, req.glucose, req.daily_steps, req.active_symptoms,
    ]], dtype=np.float32)

    if risk_model is not None:
        raw = risk_model.predict(features)[0]
        cardio = round(float(np.clip(raw[0], 2, 98)), 1)
        neuro = round(float(np.clip(raw[1], 2, 98)), 1)
        metabolic = round(float(np.clip(raw[2], 2, 98)), 1)
        composite = round(float(np.clip(raw[3], 5, 99)), 1)
        confidence = round(float(np.clip(raw[4], 65, 99)), 1)
    else:
        cardio = round(min(95, max(5, 10 + max(0, req.systolic_bp - 115) * 0.5 + req.active_symptoms * 3)), 1)
        neuro = round(min(92, max(4, 8 + max(0, req.age - 25) * 0.3 + max(0, 96 - req.spo2) * 3)), 1)
        metabolic = round(min(94, max(5, 9 + max(0, req.glucose - 95) * 0.35)), 1)
        composite = round(max(10, 100 - (0.4 * cardio + 0.3 * neuro + 0.3 * metabolic)), 1)
        confidence = round(min(98, 82 + req.active_symptoms * 2.1), 1)

    return {
        "cardiovascular_risk": cardio,
        "neurodegenerative_risk": neuro,
        "metabolic_inflammation_risk": metabolic,
        "composite_health_score": composite,
        "ai_analyzer_confidence": confidence,
        "organ_scores": {
            "neurology": round(float(np.clip(100 - neuro * 0.55, 52, 99)), 1),
            "cardiology": round(float(np.clip(100 - cardio * 0.55, 50, 99)), 1),
            "pulmonology": round(float(np.clip(req.spo2 - 1.2 + (req.daily_steps / 10000) * 1.5, 62, 99)), 1),
            "hepatology": round(float(np.clip(100 - metabolic * 0.42, 58, 99)), 1),
            "nephrology": round(float(np.clip(100 - (cardio * 0.25 + metabolic * 0.25), 58, 99)), 1),
            "gastroenterology": round(float(np.clip(100 - metabolic * 0.38, 60, 99)), 1),
            "orthopedics": round(float(np.clip(78 + (req.daily_steps / 10000) * 16 - req.active_symptoms * 1.8, 55, 98)), 1),
        },
        "inputs": req.model_dump(),
        "model": "Multi-Output GradientBoostingRegressor" if risk_model is not None else "Fallback Formula",
    }


@app.post("/predict")
async def predict_disease(
    request: SymptomRequest,
    x_gemini_api_key: Optional[str] = Header(default=None),
):
    if model is None or symptoms_list is None:
        raise HTTPException(status_code=500, detail="Model not loaded. Run train_model.py first.")

    input_vector = np.zeros(len(symptoms_list), dtype=np.float32)
    matched_symptoms = []
    unmatched_inputs = []

    for symptom in request.symptoms:
        raw = symptom.strip().lower()
        norm_space = raw.replace("_", " ")
        norm_under = norm_space.replace(" ", "_")

        candidates = []
        if norm_under in symptoms_list:
            candidates.append(norm_under)
        elif norm_space in SYNONYMS:
            candidates.extend(SYNONYMS[norm_space])
        elif norm_under in SYNONYMS:
            candidates.extend(SYNONYMS[norm_under])
        if not candidates:
            substr = [s for s in symptoms_list if norm_under in s]
            if substr:
                candidates.extend(substr[:2])
            else:
                candidates.extend(difflib.get_close_matches(norm_under, symptoms_list, n=1, cutoff=0.68))

        hit = False
        for c in candidates:
            if c in symptoms_list:
                input_vector[symptoms_list.index(c)] = 1.0
                if c not in matched_symptoms:
                    matched_symptoms.append(c)
                hit = True
        if not hit:
            unmatched_inputs.append(symptom)

    if not matched_symptoms:
        return {
            "predictions": [],
            "primary_prediction": "Insufficient Recognized Symptoms",
            "matched_symptoms": [],
            "unmatched_inputs": unmatched_inputs,
            "message": "Try standard symptoms such as high_fever, chest_pain, tingling_in_hands_feet, or wheezing.",
            "disclaimer": "This is not a medical diagnosis. Consult a licensed doctor before taking any medication.",
        }

    input_df = pd.DataFrame([input_vector], columns=symptoms_list)
    probs = model.predict_proba(input_df)[0]
    raw_classes = model.classes_
    if label_encoder is not None and np.issubdtype(np.array(raw_classes).dtype, np.integer):
        classes = label_encoder.inverse_transform(raw_classes)
    else:
        classes = raw_classes

    sorted_indices = np.argsort(probs)[::-1]
    diseases_meta = disease_metadata.get("diseases", {})
    results = []
    for i in range(min(5, len(sorted_indices))):
        idx = sorted_indices[i]
        d_name = str(classes[idx])
        meta = diseases_meta.get(d_name, {})
        results.append({
            "disease": d_name,
            "probability": round(float(probs[idx]) * 100, 2),
            "organ_system": meta.get("organ_system", "neurology"),
            "urgency": meta.get("urgency", "Moderate"),
            "specialist": meta.get("specialist", "General Physician"),
            "structures": meta.get("structures", []),
            "summary": meta.get("summary", ""),
            "tests": meta.get("tests", []),
        })

    # Dynamic certainty score computed from probability entropy/margin
    top_p = float(probs[sorted_indices[0]])
    second_p = float(probs[sorted_indices[1]]) if len(sorted_indices) > 1 else 0.0
    confidence_gap = round(min(99.0, max(35.0, (top_p * 100) + (top_p - second_p) * 35)), 1)

    top_names = ", ".join([f"{r['disease']} ({r['probability']}%)" for r in results[:3]])
    gemini_synthesis = generate_with_gemini(
        f"As a clinical triage specialist, give 3 crisp bullet points explaining why symptoms "
        f"[{', '.join(matched_symptoms)}] correlate with [{top_names}], which exact nerves or "
        f"anatomical structures are involved, and urgent red flags requiring ER care. Under 120 words.",
        runtime_key=request.gemini_api_key or x_gemini_api_key,
    )

    return {
        "predictions": results,
        "primary_prediction": results[0]["disease"],
        "confidence_score": confidence_gap,
        "matched_symptoms": matched_symptoms,
        "unmatched_inputs": unmatched_inputs,
        "gemini_synthesis": gemini_synthesis,
        "model_stats": disease_metadata.get("stats", {}),
        "disclaimer": "This is not a medical diagnosis. Consult a licensed doctor before taking any medication.",
    }


@app.post("/medical-info")
async def get_medical_field_info(
    request: MedicalInfoRequest,
    x_gemini_api_key: Optional[str] = Header(default=None),
):
    focus_target = request.nerve or request.structure or request.disease or request.organ
    prompt = f"""
You are a senior clinical anatomist and medical specialist for MedAccess M+.
Return ONLY valid JSON (no markdown fences) for:
- Organ System: {request.organ}
- Anatomical Partition: {request.structure or 'General'}
- Nerve / Pathway: {request.nerve or 'Autonomic and cranial/spinal innervation'}
- Disease Focus: {request.disease or 'Key clinical conditions'}
- Question: {request.question or 'Explain anatomical role, nerve innervation, vascular supply, diagnostics, and red flags.'}

JSON keys:
"title": string,
"anatomicalRole": string (2-3 sentences),
"nerveInnervation": string (2 sentences naming exact cranial/spinal nerves and receptors),
"vascularSupply": string (1-2 sentences),
"clinicalConditions": array of 3 condition names,
"diagnosticWorkup": array of 3 key diagnostic tests,
"redFlags": array of 2-3 urgent warning signs
"""
    ai_text = generate_with_gemini(prompt, runtime_key=request.gemini_api_key or x_gemini_api_key)
    if ai_text:
        try:
            cleaned = ai_text.strip()
            if cleaned.startswith("```"):
                cleaned = cleaned.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
                if cleaned.lower().startswith("json"):
                    cleaned = cleaned[4:].strip()
            parsed = json.loads(cleaned)
            parsed["source"] = "Gemini 2.5 Flash Clinical AI"
            return parsed
        except Exception as e:
            print(f"[medical-info] JSON parse fallback: {e}")

    return {
        "title": f"{focus_target} — Clinical Field Overview",
        "anatomicalRole": f"The {focus_target} in the {request.organ} system regulates physiological transduction, structural stability, and organ homeostasis.",
        "nerveInnervation": f"Innervated by specialized autonomic (sympathetic/vagal) and somatic nerve branches coordinating vascular tone, motor feedback, and visceral nociception.",
        "vascularSupply": f"Perfused by segmental arterial branches drained through deep venous plexuses assessable via Doppler ultrasound or contrast angiography.",
        "clinicalConditions": [
            f"Neuropathic or ischemic {request.organ} impairment",
            "Inflammatory or autoimmune tissue involvement",
            "Structural / degenerative dysfunction",
        ],
        "diagnosticWorkup": [
            "High-Resolution Contrast MRI / CT",
            "Nerve Conduction & Electrophysiology Study",
            "Targeted Biomarker & Metabolic Blood Panel",
        ],
        "redFlags": [
            "Sudden focal weakness, severe chest/flank pain, or visual loss",
            "Syncope, confusion, or oxygen saturation below 92%",
        ],
        "source": "Clinical Reference Base (Verify GEMINI_API_KEY for live synthesis)",
    }


@app.post("/analyze-report")
async def analyze_report(
    file: UploadFile = File(...),
    x_gemini_api_key: Optional[str] = Header(default=None),
):
    temp_path = f"temp_{file.filename}"
    with open(temp_path, "wb") as buffer:
        buffer.write(await file.read())
    try:
        return await analyze_medical_report(temp_path, api_key=x_gemini_api_key)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


@app.post("/chat")
async def chat_with_bot(
    request: ChatRequest,
    x_gemini_api_key: Optional[str] = Header(default=None),
):
    ctx = f" Clinical context: {request.context}." if request.context else ""
    ai_text = generate_with_gemini(
        f"You are MedAccess Clinical Copilot.{ctx} User asks: {request.message}. "
        f"Respond concisely with accurate anatomical/medical insight and a short disclaimer.",
        runtime_key=request.gemini_api_key or x_gemini_api_key,
    )
    if ai_text:
        return {"response": ai_text, "gemini_active": True}
    return {
        "response": (
            "Live Gemini chat needs a valid `GEMINI_API_KEY` in `ai-service/.env` or the **Gemini Key** modal. "
            "Your ML Disease Predictor, Risk Stratification Engine, and 3D Nerve Dissection Explorer remain fully active!"
        ),
        "gemini_active": False,
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
