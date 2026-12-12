"use client";
import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { PRIVACY_KEY, readPrivacy, encodePrivacy } from "@/lib/privacy";

let fallback = false;
let storageFailed = false;
const listeners = new Set<() => void>();
function snapshot() {
  if (storageFailed) return fallback;
  try { return readPrivacy(localStorage.getItem(PRIVACY_KEY)); } catch { return fallback; }
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  const storage = (e: StorageEvent) => { if (e.key === PRIVACY_KEY || e.key === null) fn(); };
  window.addEventListener("storage", storage);
  return () => { listeners.delete(fn); window.removeEventListener("storage", storage); };
}
function toggle() {
  fallback = !snapshot();
  try { localStorage.setItem(PRIVACY_KEY, encodePrivacy(fallback)); storageFailed = false; } catch { storageFailed = true; }
  listeners.forEach(fn => fn());
}
const Context = createContext(false);
export function PrivacyProvider({children}: {children: ReactNode}) {
  const hidden = useSyncExternalStore(subscribe, snapshot, () => true);
  return <Context.Provider value={hidden}>{children}</Context.Provider>;
}
export const usePrivacy = () => useContext(Context);
const GateContext = createContext(false);
export const usePrivacyGate = () => useContext(GateContext);
export function PrivacyToggle() {
  const hidden = usePrivacy();
  return <button type="button" onClick={toggle} aria-pressed={hidden} aria-label={hidden ? "Показать финансы" : "Скрыть финансы"} className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-3 text-caption font-semibold">{hidden ? <EyeOff className="size-5"/> : <Eye className="size-5"/>}<span>{hidden ? "Скрыто" : "Приватность"}</span></button>;
}
export function PrivacyGate({children, label = "Финансовые данные"}: {children: ReactNode; label?: string}) {
  const hidden = usePrivacy();
  return <><GateContext.Provider value={hidden}><div hidden={hidden} inert={hidden} aria-hidden={hidden || undefined} style={hidden ? {display: "none"} : {display: "contents"}}>{children}</div></GateContext.Provider>{hidden && <section className="rounded-field border border-line bg-surface p-4 text-center" aria-label={label}><EyeOff className="mx-auto mb-2 size-5"/><p className="text-body">{label} скрыты</p><p className="mt-1 text-caption text-ink-3">Отключите приватность для просмотра и редактирования.</p></section>}</>;
}
