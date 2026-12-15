import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { balanceOf, type ActionResult, type AppState, type Member } from "./logic";
import { createSeedState } from "./seed";

const STORAGE_KEY = "skillswap:v1";

interface SkillSwapContext {
  /** null until the saved data has been read from the browser. */
  state: AppState | null;
  me: Member | null;
  balance: number;
  now: number;
  run: (action: (state: AppState, now: number) => ActionResult) => ActionResult;
  switchMember: (id: string) => void;
  reset: () => void;
}

const Ctx = createContext<SkillSwapContext | null>(null);

function load(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      if (
        parsed.version === 1 &&
        Array.isArray(parsed.members) &&
        Array.isArray(parsed.offers) &&
        Array.isArray(parsed.bookings) &&
        Array.isArray(parsed.transactions)
      ) {
        return parsed as AppState;
      }
    }
  } catch {
    // Unreadable saved data falls back to a fresh demo.
  }
  return createSeedState(Date.now());
}

export function SkillSwapProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const [now, setNow] = useState(0);
  const latest = useRef<AppState | null>(null);

  const commit = useCallback((next: AppState) => {
    latest.current = next;
    setState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage can be full or blocked; the app still works for this visit.
    }
  }, []);

  useEffect(() => {
    setNow(Date.now());
    commit(load());
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, [commit]);

  const value = useMemo<SkillSwapContext>(() => {
    const me = state?.members.find((m) => m.id === state.currentMemberId) ?? null;
    return {
      state,
      me,
      now,
      balance: state && me ? balanceOf(state, me.id) : 0,
      run: (action) => {
        const current = latest.current;
        if (!current) return { ok: false, message: "SkillSwap is still loading. Try again." };
        const at = Date.now();
        const result = action(current, at);
        if (result.ok) commit(result.state);
        setNow(at);
        return result;
      },
      switchMember: (id) => {
        const current = latest.current;
        if (current && current.members.some((m) => m.id === id)) {
          commit({ ...current, currentMemberId: id });
        }
      },
      reset: () => {
        const at = Date.now();
        setNow(at);
        commit(createSeedState(at));
      },
    };
  }, [state, now, commit]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSkillSwap(): SkillSwapContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useSkillSwap must be used inside SkillSwapProvider");
  return ctx;
}
