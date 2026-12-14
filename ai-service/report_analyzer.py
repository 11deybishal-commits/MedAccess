import json
import os
from typing import Optional
from dotenv import load_dotenv

try:
    from google import genai
    from google.genai import types
    HAS_GENAI = True
except ImportError:
    genai = None
    types = None
    HAS_GENAI = False

load_dotenv()
ENV_GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()

MIME_TYPES = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
}


async def analyze_medical_report(file_path: str, api_key: Optional[str] = None):
    file_ext = os.path.splitext(file_path)[1].lower()
    mime_type = MIME_TYPES.get(file_ext)
    if not mime_type:
        return {"error": "Unsupported file format. Upload PDF, PNG, JPG, or WEBP."}

    active_key = (api_key or "").strip() or ENV_GEMINI_API_KEY
    if not active_key or not HAS_GENAI:
        return {"error": "Gemini API key or google-genai SDK missing."}

    with open(file_path, "rb") as f:
        file_bytes = f.read()

    client = genai.Client(api_key=active_key)
    prompt = """
You are a clinical pharmacist and medical document AI for MedAccess M+.
Analyze this uploaded prescription or medical/lab report (PDF or image) and return ONLY valid JSON (no markdown fences) with these keys:
{
  "classification": "Primary medical specialty / category (e.g. Cardiology, Neurology, Endocrinology, Pulmonology, General Medicine)",
  "summary": "2 concise clinical sentences summarizing the prescription or report.",
  "medications": [
    { "name": "Drug name", "dosage": "e.g. 500mg", "frequency": "e.g. Twice daily", "duration": "e.g. 7 days" }
  ],
  "extracted_vitals": {
    "heart_rate": number or null,
    "systolic_bp": number or null,
    "diastolic_bp": number or null,
    "spo2": number or null,
    "glucose": number or null,
    "weight_kg": number or null,
    "height_cm": number or null,
    "temperature": number or null
  },
  "precautions": ["1-3 key precautions or drug-interaction notes"],
  "urgency": "Low" | "Moderate" | "High"
}
If a vital sign is not present in the document, set its value to null.
"""

    last_err = None
    for model_name in ("gemini-2.5-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite"):
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=[
                    types.Part.from_bytes(data=file_bytes, mime_type=mime_type),
                    prompt,
                ],
            )
            if response and response.text:
                cleaned = response.text.strip()
                if cleaned.startswith("```"):
                    cleaned = cleaned.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
                    if cleaned.lower().startswith("json"):
                        cleaned = cleaned[4:].strip()
                try:
                    parsed = json.loads(cleaned)
                    meds = parsed.get("medications") or []
                    med_lines = "\n".join(
                        [f"- {m.get('name', '')} {m.get('dosage', '')} ({m.get('frequency', '')}, {m.get('duration', '')})" for m in meds]
                    )
                    formatted_text = (
                        f"Classification: {parsed.get('classification', 'General Medicine')}\n"
                        f"Urgency: {parsed.get('urgency', 'Moderate')}\n\n"
                        f"Summary:\n{parsed.get('summary', '')}\n\n"
                        + (f"Prescribed Medications:\n{med_lines}\n\n" if med_lines else "")
                        + f"Precautions:\n" + "\n".join(f"- {p}" for p in (parsed.get("precautions") or []))
                    )
                    return {
                        "analysis": formatted_text,
                        "classification": parsed.get("classification", "General Medicine"),
                        "summary": parsed.get("summary", ""),
                        "medications": meds,
                        "extracted_vitals": parsed.get("extracted_vitals") or {},
                        "precautions": parsed.get("precautions") or [],
                        "urgency": parsed.get("urgency", "Moderate"),
                        "disclaimer": "This is not a medical diagnosis. Consult a licensed doctor before taking any medication.",
                    }
                except Exception:
                    return {
                        "analysis": response.text,
                        "disclaimer": "This is not a medical diagnosis. Consult a licensed doctor before taking any medication.",
                    }
        except Exception as e:
            last_err = e

    return {"error": f"Gemini document analysis error: {last_err}"}
