"use client";
// Cliente da API usado pelas telas: manda a matrícula (x-usuario) e transforma erro de regra em mensagem legível.
import { useCallback, useEffect, useState } from "react";

export class ErroApi extends Error {
  rn?: string; status: number;
  constructor(mensagem: string, status: number, rn?: string) { super(mensagem); this.status = status; this.rn = rn; }
}

const CHAVE = "kemia.matricula";
export const lerMatricula = () => { try { return localStorage.getItem(CHAVE) ?? ""; } catch { return ""; } };
export const gravarMatricula = (m: string) => { try { localStorage.setItem(CHAVE, m); } catch { /* sem armazenamento: segue sem lembrar */ } };

export async function api<T = any>(url: string, corpo?: unknown): Promise<T> {
  const r = await fetch(url, {
    method: corpo === undefined ? "GET" : "POST", cache: "no-store",
    headers: { "Content-Type": "application/json", "x-usuario": lerMatricula() },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new ErroApi(j.erro ?? `Erro ${r.status}`, r.status, j.rn);
  return j as T;
}

export function useApi<T = any>(url: string) {
  const [dados, setDados] = useState<T | null>(null);
  const [erro, setErro] = useState<ErroApi | null>(null);
  const recarregar = useCallback(async () => {
    try { setDados(await api<T>(url)); setErro(null); } catch (e) { setErro(e as ErroApi); }
  }, [url]);
  useEffect(() => { void recarregar(); }, [recarregar]);
  return { dados, erro, recarregar };
}

export const mensagem = (e: unknown) => (e instanceof ErroApi && e.rn ? `${e.rn} · ${e.message}` : e instanceof Error ? e.message : String(e));
