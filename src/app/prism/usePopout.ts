import { useCallback, useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';

export const POPOUT_PARAM = 'popout';

export function useIsPopout(): boolean {
  const [params] = useSearchParams();
  return params.get(POPOUT_PARAM) === '1';
}

export function usePopout() {
  const location = useLocation();
  return useCallback(() => {
    const sep = location.search ? '&' : '?';
    const url = `${location.pathname}${location.search}${sep}${POPOUT_PARAM}=1${location.hash}`;
    window.open(
      url,
      `prism-popout-${location.pathname}-${Date.now()}`,
      'noopener,noreferrer,width=1280,height=900'
    );
  }, [location]);
}

export type DockRegion =
  | 'full'
  | 'left'
  | 'right'
  | 'top'
  | 'bottom'
  | 'tl'
  | 'tr'
  | 'bl'
  | 'br';

interface ScreenBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface ScreenInfo extends ScreenBounds {
  label: string;
  isPrimary: boolean;
}

function regionBounds(b: ScreenBounds, region: DockRegion): ScreenBounds {
  const { left, top, width, height } = b;
  const halfW = Math.floor(width / 2);
  const halfH = Math.floor(height / 2);
  switch (region) {
    case 'full':   return { left, top, width, height };
    case 'left':   return { left, top, width: halfW, height };
    case 'right':  return { left: left + halfW, top, width: width - halfW, height };
    case 'top':    return { left, top, width, height: halfH };
    case 'bottom': return { left, top: top + halfH, width, height: height - halfH };
    case 'tl':     return { left, top, width: halfW, height: halfH };
    case 'tr':     return { left: left + halfW, top, width: width - halfW, height: halfH };
    case 'bl':     return { left, top: top + halfH, width: halfW, height: height - halfH };
    case 'br':     return { left: left + halfW, top: top + halfH, width: width - halfW, height: height - halfH };
  }
}

export function useScreens(): ScreenInfo[] {
  const [screens, setScreens] = useState<ScreenInfo[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      // Modern Window Management API (Chromium-based).
      const w = window as unknown as {
        getScreenDetails?: () => Promise<{
          screens: Array<{
            availLeft: number;
            availTop: number;
            availWidth: number;
            availHeight: number;
            label?: string;
            isPrimary?: boolean;
          }>;
        }>;
      };
      if (typeof w.getScreenDetails === 'function') {
        try {
          const details = await w.getScreenDetails();
          if (cancelled) return;
          setScreens(
            details.screens.map((s, i) => ({
              left: s.availLeft,
              top: s.availTop,
              width: s.availWidth,
              height: s.availHeight,
              label: s.label || `Display ${i + 1}`,
              isPrimary: !!s.isPrimary,
            })),
          );
          return;
        } catch {
          // permission denied or unsupported — fall through
        }
      }
      // Fallback: just the current screen.
      const s = window.screen as Screen & { availLeft?: number; availTop?: number };
      setScreens([
        {
          left: s.availLeft ?? 0,
          top: s.availTop ?? 0,
          width: s.availWidth,
          height: s.availHeight,
          label: 'This display',
          isPrimary: true,
        },
      ]);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return screens;
}

export function dockTo(screen: ScreenBounds, region: DockRegion): void {
  const b = regionBounds(screen, region);
  try {
    window.moveTo(b.left, b.top);
    window.resizeTo(b.width, b.height);
  } catch {
    // Some browsers ignore moveTo/resizeTo on non-popup windows.
  }
}
