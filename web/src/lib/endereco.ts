import type { Classe } from "./abc.ts";

// RN01: LOCAL-RUA-PRATELEIRA-NIVEL, ex.: C2-A-03-2
export const LOCAIS = ["C1", "C2", "C3", "C4", "FAB", "PAT"] as const;
export type Local = (typeof LOCAIS)[number];
export type TipoArmazenagem = "prateleira" | "rack_barras" | "piso" | "externo_coberto"; // RN02

const RE = /^(C[1-4]|FAB|PAT)-([A-Z])-(\d{2})-(\d)$/;

export function parseEndereco(codigo: string) {
  const m = RE.exec(codigo.trim().toUpperCase());
  if (!m) return null;
  return { local: m[1] as Local, rua: m[2], prateleira: Number(m[3]), nivel: Number(m[4]) };
}
export const enderecoValido = (c: string) => parseEndereco(c) !== null;

export interface Endereco {
  codigo: string; tipo: TipoArmazenagem; capacidade: number;
  distanciaSaidaM: number; nivel: number; livre: boolean;
}

// RN02 (tipo compatível) + RN08 (capacidade) + RN03 (A perto e níveis 2-3, C longe).
export function sugerirEndereco(
  item: { tipo: TipoArmazenagem; classeGiro: Classe; quantidade: number },
  enderecos: Endereco[],
): Endereco | null {
  const ok = enderecos
    .filter((e) => e.livre && e.tipo === item.tipo && e.capacidade >= item.quantidade)
    .sort((x, y) => x.distanciaSaidaM - y.distanciaSaidaM);
  if (ok.length === 0) return null;
  const alvo = { A: 0, B: 0.5, C: 1 }[item.classeGiro];
  const nota = (e: Endereco, i: number) => {
    const pos = ok.length === 1 ? 0 : i / (ok.length - 1);
    const penal = item.classeGiro === "A" && e.tipo === "prateleira" && ![2, 3].includes(e.nivel) ? 0.5 : 0;
    return Math.abs(pos - alvo) + penal;
  };
  return ok.map((e, i) => ({ e, s: nota(e, i) })).sort((a, b) => a.s - b.s)[0].e;
}
