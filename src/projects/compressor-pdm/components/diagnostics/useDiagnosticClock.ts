import { useEffect, useRef, useState } from 'react';
import { phaseFor, type PhaseInfo } from '../../lib/diagnosticsScenarios';

/**
 * Drives a requestAnimationFrame loop while `running` is true and exposes the
 * current `PhaseInfo`. The clock pauses cleanly: when resumed, it continues
 * from the same cycle position (no jumps).
 */
export function useDiagnosticClock(running: boolean): PhaseInfo {
  const [info, setInfo] = useState<PhaseInfo>(() => phaseFor(0));
  const elapsedRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) {
      lastTickRef.current = null;
      return;
    }
    let raf = 0;
    const tick = (t: number) => {
      if (lastTickRef.current === null) lastTickRef.current = t;
      const dt = t - lastTickRef.current;
      lastTickRef.current = t;
      elapsedRef.current += dt;
      setInfo(phaseFor(elapsedRef.current));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  return info;
}
