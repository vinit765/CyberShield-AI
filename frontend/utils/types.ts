export type Officer = {
  id: number;
  name: string;
  email: string;
  role: string;
  unit: string;
  active: boolean;
};

export type AuthResponse = {
  officer: Officer;
  access_token: string;
  expires_at: string;
};

export type SessionResponse = {
  officer: Officer;
};

export type Complaint = {
  id: number;
  investigation_id: string;
  citizen_name: string;
  complaint_text: string;
  suspicious_url?: string | null;
  fraud_amount: number;
  incident_type: string;
  scam_category: string;
  classification_confidence: number;
  threat_score: number;
  phishing_probability: number;
  risk_level: "LOW" | "MEDIUM" | "HIGH";
  summary: string;
  assigned_officer: string;
  status: string;
  location: string;
  created_at: string;
  image_path?: string | null;
  ai_insights_json?: {
    classification: {
      label: string;
      confidence: number;
      similar_patterns: Array<{
        reference_text: string;
        category: string;
        score: number;
      }>;
    };
    phishing: {
      domain: string;
      indicators: string[];
      phishing_probability: number;
      risk_level: string;
      threat_score: number;
    };
    risk_engine: {
      score: number;
      risk_level: string;
    };
    recommended_actions: string[];
    timeline?: Array<{ time: string; event: string }>;
  };
  ocr_text?: string;
  suspicious_keywords_json?: string[];
  updated_at?: string;
  timeline?: Array<{ time: string; event: string }>;
};

export type DashboardOverview = {
  metrics: Array<{ label: string; value: number | string; delta: string }>;
  category_breakdown: Array<{ name: string; value: number }>;
  risk_distribution: Array<{ name: string; value: number }>;
  complaint_trend: Array<{ date: string; count: number }>;
  high_priority_cases: Complaint[];
};

export type AlertItem = {
  id: number;
  title: string;
  severity: string;
  message: string;
  related_investigation_id: string;
  created_at: string;
};

export type IntelligenceSummary = {
  most_common_scam: string;
  top_phishing_domains: Array<{ domain: string; count: number }>;
  district_heatmap: Array<{ district: string; count: number }>;
  fraud_trends: Array<{ name: string; amount: number }>;
  recent_alerts: AlertItem[];
  repeated_patterns: Array<{
    investigation_id: string;
    category: string;
    pattern_score: number;
    reference_pattern: string;
  }>;
};
