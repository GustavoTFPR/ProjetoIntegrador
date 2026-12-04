// O celular não fala MQTT direto: pede à API (Next.js), que publica em noite/kemia/endereco/{codigo}/cmd.
// Sem EXPO_PUBLIC_API_URL o app roda em modo demonstração (a luz aparece só no painel da tela).
import type { ComandoLuz } from "./almox.ts";

const API = process.env.EXPO_PUBLIC_API_URL;
export const modoDemo = !API;
let ouvinte: ((c: ComandoLuz) => void) | null = null;
export const aoMudarLuz = (f: (c: ComandoLuz) => void) => { ouvinte = f; };

export function enviarLuz(c: ComandoLuz) {
  ouvinte?.(c);
  if (!API) return;
  fetch(`${API}/api/luz`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(c) })
    .catch(() => { /* rede da escola pode falhar: a operação no app continua valendo */ });
}
