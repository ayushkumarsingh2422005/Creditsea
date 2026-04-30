"use client";

import { useSyncExternalStore } from "react";
import { Session } from "./api";

const KEY = "lms_session";

export function getSession(): Session | null {
  const raw = getRawSession();
  return parseSession(raw);
}

export function setSession(session: Session) {
  localStorage.setItem(KEY, JSON.stringify(session));
  window.dispatchEvent(new Event("lms-session-change"));
}

export function clearSession() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("lms-session-change"));
}

function subscribe(callback: () => void) {
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener("lms-session-change", handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener("lms-session-change", handler);
  };
}

function getRawSession(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  return localStorage.getItem(KEY);
}

function parseSession(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export function useSession(): Session | null | undefined {
  const raw = useSyncExternalStore(
    subscribe,
    () => getRawSession(),
    () => undefined
  );
  if (raw === undefined) {
    return undefined;
  }
  return parseSession(raw);
}
