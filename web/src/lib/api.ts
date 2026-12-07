// Utilitários das rotas da API: leitura do corpo, validação e conversão de erros em respostas HTTP.
import { ErroRegra } from "./almox.ts";
import { supabaseDb, type Db } from "./db.ts";
import { operar, type Contexto } from "./repo.ts";
import { publicarLuz } from "./mqtt.ts";
import type { Almox } from "./almox.ts";

export class ErroEntrada extends Error {}

export const db = (): Db => supabaseDb();
export const usuarioDe = (req: Request) => (req.headers.get("x-usuario") ?? "").trim().slice(0, 40) || "web";

export async function corpo(req: Request): Promise<Record<string, unknown>> {
  try {
    const c = await req.json();
    if (c && typeof c === "object") return c as Record<string, unknown>;
  } catch { /* cai no erro abaixo */ }
  throw new ErroEntrada("Corpo da requisição deve ser um JSON.");
}
export function texto(c: Record<string, unknown>, campo: string): string {
  const v = c[campo];
  if (typeof v !== "string" || !v.trim()) throw new ErroEntrada(`Campo "${campo}" é obrigatório.`);
  return v.trim();
}
export function numero(c: Record<string, unknown>, campo: string, { inteiro = false, minimo = 0 } = {}): number {
  const v = Number(c[campo]);
  if (!Number.isFinite(v) || v <= minimo || (inteiro && !Number.isInteger(v))) throw new ErroEntrada(`Campo "${campo}" deve ser um número ${inteiro ? "inteiro " : ""}maior que ${minimo}.`);
  return v;
}
export const idDe = (v: string) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new ErroEntrada("Id inválido.");
  return n;
};

// Envolve a rota: ErroRegra -> 422 (com a regra violada), ErroEntrada -> 400, resto -> 500.
export function rota<A extends unknown[]>(fn: (...args: A) => Promise<unknown>) {
  return async (...args: A): Promise<Response> => {
    try {
      const r = await fn(...args);
      return r instanceof Response ? r : Response.json(r);
    } catch (e) {
      if (e instanceof ErroRegra) return Response.json({ erro: e.message, rn: e.rn }, { status: 422 });
      if (e instanceof ErroEntrada) return Response.json({ erro: e.message }, { status: 400 });
      console.error(e);
      return Response.json({ erro: e instanceof Error ? e.message : "Erro interno." }, { status: 500 });
    }
  };
}

// Aplica a regra, grava no banco e manda a luz para o ESP32. A luz nunca derruba a operação.
export async function executar<T>(req: Request, fn: (a: Almox) => T, ctx: Contexto = {}) {
  const { resultado, luz } = await operar(db(), usuarioDe(req), fn, ctx);
  const mqtt = await publicarLuz(luz);
  return { resultado, luz, mqtt };
}
