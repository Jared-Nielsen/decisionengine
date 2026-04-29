import { create } from 'zustand';
import { runSimulation } from '../lib/api';
import { buildInitialPrompt, buildFollowUpPrompt } from '../lib/prompts';
import { saveSession, loadSession, clearSession } from '../lib/persistence';
import type { Branch, Message, PathStep, RSEResponse, SessionState } from '../types';

interface RseState extends SessionState {
  loading: boolean;
  error: string | null;
  challengeMode: boolean;
  initFromStorage: () => void;
  setInput: (field: 'scenarioInput' | 'unitSelection' | 'contextInput', value: string) => void;
  runInitialSimulation: (apiKey: string) => Promise<void>;
  selectBranch: (branch: Branch, apiKey: string) => Promise<void>;
  resetSession: () => void;
  toggleChallengeMode: () => void;
}

const EMPTY_SESSION: SessionState = {
  conversationHistory: [],
  scenarioHistory: [],
  lastResult: null,
  scenarioInput: '',
  unitSelection: '',
  contextInput: '',
};

export const useRseStore = create<RseState>()((set, get) => ({
  ...EMPTY_SESSION,
  loading: false,
  error: null,
  challengeMode: false,

  initFromStorage() {
    const saved = loadSession();
    if (saved) set({ ...saved });
  },

  setInput(field, value) {
    set({ [field]: value });
  },

  toggleChallengeMode() {
    set((s) => ({ challengeMode: !s.challengeMode }));
  },

  async runInitialSimulation(apiKey) {
    const { scenarioInput, unitSelection, contextInput } = get();
    if (!scenarioInput.trim()) return;

    set({ loading: true, error: null });
    try {
      const userPrompt = buildInitialPrompt(scenarioInput, unitSelection, contextInput);
      const history: Message[] = [];
      const result: RSEResponse = await runSimulation(history, userPrompt, apiKey);

      const newHistory: Message[] = [
        { role: 'user', content: userPrompt },
        { role: 'assistant', content: JSON.stringify(result) },
      ];

      const next: SessionState = {
        conversationHistory: newHistory,
        scenarioHistory: [],
        lastResult: result,
        scenarioInput,
        unitSelection,
        contextInput,
      };
      set({ ...next, loading: false });
      saveSession(next);
    } catch (e) {
      set({ loading: false, error: e instanceof Error ? e.message : String(e) });
    }
  },

  async selectBranch(branch, apiKey) {
    const { conversationHistory, scenarioHistory, lastResult } = get();
    const aiRecommendation = lastResult?.recommended_path ?? branch.id;
    const escalationRequired = lastResult?.escalation_required ?? false;

    set({ loading: true, error: null });
    try {
      const updatedHistory: PathStep[] = [
        ...scenarioHistory,
        {
          action: branch.action,
          effect: branch.immediate_effect,
          branchId: branch.id,
          aiRecommendation,
          riskLevel: branch.risk_level,
          escalationRequired,
        },
      ];

      const userPrompt = buildFollowUpPrompt(
        branch.id,
        branch.action,
        branch.immediate_effect,
        updatedHistory,
      );

      const result: RSEResponse = await runSimulation(conversationHistory, userPrompt, apiKey);

      const newHistory: Message[] = [
        ...conversationHistory,
        { role: 'user', content: userPrompt },
        { role: 'assistant', content: JSON.stringify(result) },
      ];

      const next: Partial<SessionState> = {
        conversationHistory: newHistory,
        scenarioHistory: updatedHistory,
        lastResult: result,
      };
      set({ ...next, loading: false });
      saveSession({ ...get(), ...next } as SessionState);
    } catch (e) {
      set({ loading: false, error: e instanceof Error ? e.message : String(e) });
    }
  },

  resetSession() {
    clearSession();
    set({ ...EMPTY_SESSION, loading: false, error: null, challengeMode: false });
  },
}));
