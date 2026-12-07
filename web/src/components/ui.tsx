import type { ReactNode } from "react";

export function Alerta({ erro, ok }: { erro?: string | null; ok?: string | null }) {
  if (erro) return <div className="alerta erro" role="alert">{erro}</div>;
  if (ok) return <div className="alerta ok" role="status">{ok}</div>;
  return null;
}
export const Classe = ({ c }: { c: string }) => <span className={`classe c${c}`}>{c}</span>;
export const Card = ({ titulo, children }: { titulo?: string; children: ReactNode }) => (
  <section className="card">{titulo && <h2>{titulo}</h2>}{children}</section>
);
export const Carregando = ({ dados, erro }: { dados: unknown; erro: Error | null }) =>
  erro ? <Alerta erro={`Não foi possível carregar: ${erro.message}`} /> : dados ? null : <p className="mudo">Carregando…</p>;
export const STATUS: Record<string, string> = { aberta: "Aberta", em_separacao: "Em separação", concluida: "Concluída", nao_concluida: "Não concluída" };
