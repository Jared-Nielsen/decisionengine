import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

interface CopilotContextValue {
  isOpen: boolean;
  pendingPrompt: string | null;
  open(prompt?: string): void;
  close(): void;
  toggle(): void;
  clearPendingPrompt(): void;
}

const Ctx = createContext<CopilotContextValue | null>(null);

export function CopilotProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  const open = useCallback((prompt?: string) => {
    if (prompt) setPendingPrompt(prompt);
    setIsOpen(true);
  }, []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((v) => !v), []);
  const clearPendingPrompt = useCallback(() => setPendingPrompt(null), []);

  const value = useMemo<CopilotContextValue>(
    () => ({ isOpen, pendingPrompt, open, close, toggle, clearPendingPrompt }),
    [isOpen, pendingPrompt, open, close, toggle, clearPendingPrompt],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCopilot(): CopilotContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCopilot must be used inside <CopilotProvider>');
  return ctx;
}
