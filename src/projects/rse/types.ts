export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type BranchId = 'A' | 'B' | 'C';
export type ConditionStatus = 'normal' | 'warning' | 'critical';

export interface Condition {
  unit: string;
  parameter: string;
  value: string;
  status: ConditionStatus;
}

export interface Branch {
  id: BranchId;
  action: string;
  description: string;
  immediate_effect: string;
  downstream_impact: string;
  risk_level: RiskLevel;
  risk_note: string;
  time_to_event?: string;
}

export interface RSEResponse {
  scenario_title: string;
  situation_summary: string;
  current_conditions: Condition[];
  branches: Branch[];
  recommended_path: BranchId;
  recommended_reason: string;
  escalation_required: boolean;
  escalation_note: string | null;
}

export interface PathStep {
  action: string;
  effect: string;
  branchId?: BranchId;
  aiRecommendation?: BranchId;
  riskLevel?: RiskLevel;
  escalationRequired?: boolean;
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export interface SessionState {
  conversationHistory: Message[];
  scenarioHistory: PathStep[];
  lastResult: RSEResponse | null;
  scenarioInput: string;
  unitSelection: string;
  contextInput: string;
}
