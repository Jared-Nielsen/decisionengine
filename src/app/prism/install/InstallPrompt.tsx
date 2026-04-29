import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

/**
 * BeforeInstallPromptEvent isn't in the standard lib.dom yet — type it locally.
 * Chromium fires this event when the page is eligible to be installed as a PWA.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISSED_KEY = 'prism.install.dismissedAt';
const DISMISS_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function recentlyDismissed(): boolean {
  try {
    const at = window.localStorage.getItem(DISMISSED_KEY);
    if (!at) return false;
    return Date.now() - Number(at) < DISMISS_TTL_MS;
  } catch {
    return false;
  }
}

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    // iOS Safari quirk
    (window.navigator as { standalone?: boolean }).standalone === true
  );
}

/**
 * Floating "Install PRISM" chip that appears when Chromium fires
 * `beforeinstallprompt`. Click to surface the native install dialog.
 *
 * Renders nothing if:
 *  - the app is already installed (display-mode: standalone)
 *  - the browser doesn't fire the event (Safari, Firefox)
 *  - the user dismissed the chip in the last 7 days
 */
export function InstallPrompt() {
  const [evt, setEvt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState<boolean>(() => isStandalone());

  useEffect(() => {
    if (installed) return;
    if (recentlyDismissed()) return;

    const onBefore = (e: Event) => {
      e.preventDefault();
      setEvt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setEvt(null);
    };
    window.addEventListener('beforeinstallprompt', onBefore);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBefore);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [installed]);

  if (installed || !evt) return null;

  const onInstall = async () => {
    try {
      await evt.prompt();
      const { outcome } = await evt.userChoice;
      if (outcome === 'accepted') {
        setEvt(null);
      } else {
        try {
          window.localStorage.setItem(DISMISSED_KEY, String(Date.now()));
        } catch { /* noop */ }
        setEvt(null);
      }
    } catch {
      setEvt(null);
    }
  };

  const onDismiss = () => {
    try {
      window.localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    } catch { /* noop */ }
    setEvt(null);
  };

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[1200]">
      <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-ink-900/95 px-3 py-1.5 shadow-lg backdrop-blur">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/30">
          <Download className="h-3.5 w-3.5" />
        </span>
        <div className="flex flex-col leading-tight">
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-200">
            Install PRISM
          </span>
          <span className="text-[10px] text-slate-400">
            Add to desktop · multi-monitor friendly
          </span>
        </div>
        <button
          type="button"
          onClick={onInstall}
          className="ml-2 rounded-md border border-amber-400/40 bg-amber-400/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-400/25"
        >
          Install
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss install prompt"
          className="rounded p-1 text-slate-400 transition hover:bg-ink-800 hover:text-amber-200"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
