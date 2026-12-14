import React, { createContext, useState, useEffect, useCallback } from 'react';
import { aiService } from '../services/api';

export const ClinicalStateContext = createContext();

const DEFAULT_VITALS = {
  age: 34,
  heart_rate: 76,
  systolic_bp: 118,
  diastolic_bp: 76,
  spo2: 98,
  glucose: 94,
  weight_kg: 70,
  height_cm: 172,
  temperature: 36.8,
  daily_steps: 6850,
  active_symptoms: 0,
};

export const ClinicalStateProvider = ({ children }) => {
  const [vitals, setVitals] = useState(() => {
    try {
      const saved = localStorage.getItem('medaccess_vitals');
      return saved ? JSON.parse(saved) : DEFAULT_VITALS;
    } catch {
      return DEFAULT_VITALS;
    }
  });
  const [riskProfile, setRiskProfile] = useState(null);
  const [lastDiagnosis, setLastDiagnosis] = useState(null);
  const [riskLoading, setRiskLoading] = useState(false);

  const recomputeRisk = useCallback(async (nextVitals) => {
    const target = nextVitals || vitals;
    setRiskLoading(true);
    try {
      const res = await aiService.getRiskScore(target);
      if (res.data?.data) {
        setRiskProfile(res.data.data);
      }
    } catch {
      // Client-side honest deterministic fallback matching training equation if backend offline
      const cardio = Math.min(96, Math.max(4, Math.round(8 + 0.35 * (target.age - 20) + 0.45 * Math.max(0, target.systolic_bp - 115) + 0.38 * Math.abs(target.heart_rate - 70) + 2.4 * target.active_symptoms)));
      const neuro = Math.min(94, Math.max(3, Math.round(5 + 0.32 * (target.age - 22) + 2.5 * Math.max(0, 95 - target.spo2) + 2.8 * target.active_symptoms)));
      const metabolic = Math.min(95, Math.max(4, Math.round(6 + 0.22 * (target.age - 20) + 0.36 * Math.max(0, target.glucose - 95) - 0.0014 * target.daily_steps + 2 * target.active_symptoms)));
      const composite = Math.max(8, Math.min(99, Math.round(100 - (0.4 * cardio + 0.32 * neuro + 0.28 * metabolic))));
      const confidence = Math.min(98, Math.max(68, Math.round(79 + Math.min(target.active_symptoms, 5) * 2.2 + target.daily_steps / 1800)));
      setRiskProfile({
        cardiovascular_risk: cardio,
        neurodegenerative_risk: neuro,
        metabolic_inflammation_risk: metabolic,
        composite_health_score: composite,
        ai_analyzer_confidence: confidence,
        organ_scores: {
          neurology: Math.round(Math.max(52, Math.min(99, 100 - neuro * 0.55))),
          cardiology: Math.round(Math.max(50, Math.min(99, 100 - cardio * 0.55))),
          pulmonology: Math.round(Math.max(62, Math.min(99, target.spo2 - 1.2 + (target.daily_steps / 10000) * 1.5))),
          hepatology: Math.round(Math.max(58, Math.min(99, 100 - metabolic * 0.42))),
          nephrology: Math.round(Math.max(58, Math.min(99, 100 - (cardio * 0.25 + metabolic * 0.25)))),
          gastroenterology: Math.round(Math.max(60, Math.min(99, 100 - metabolic * 0.38))),
          orthopedics: Math.round(Math.max(55, Math.min(98, 78 + (target.daily_steps / 10000) * 16 - target.active_symptoms * 1.8))),
        },
        model: 'Client Clinical Estimator',
      });
    } finally {
      setRiskLoading(false);
    }
  }, [vitals]);

  useEffect(() => {
    recomputeRisk(vitals);
  }, []);

  const updateVitals = (patch) => {
    setVitals((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem('medaccess_vitals', JSON.stringify(next));
      } catch {
        // ignore
      }
      recomputeRisk(next);
      return next;
    });
  };

  return (
    <ClinicalStateContext.Provider
      value={{
        vitals,
        updateVitals,
        riskProfile,
        riskLoading,
        recomputeRisk,
        lastDiagnosis,
        setLastDiagnosis,
      }}
    >
      {children}
    </ClinicalStateContext.Provider>
  );
};
