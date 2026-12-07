"use client";
import { Card, Carregando } from "@/components/ui";
import { useApi } from "@/lib/cliente";

interface Indicadores {
  tempoMedioMin: number | null; acuracidadeAmostra: number | null; acuracidadeEmpresa: number; naoLocalizados: number; errosBarrados: number;
  devolucoesRegistradasPct: number | null; requisicoes: number; concluidas: number; contagensAbertas: number; devolucoesPendentes: number;
  ocupacao: { local: string; total: number; ocupados: number; pct: number }[];
}
const fmt = (v: number | null, un = "") => (v === null ? "—" : `${String(v).replace(".", ",")}${un}`);

export default function Painel() {
  const { dados: i, erro } = useApi<Indicadores>("/api/indicadores");
  return (
    <>
      <h1>Painel</h1>
      <p>Indicadores do almoxarifado em tempo real.</p>
      <Carregando dados={i} erro={erro} />
      {i && (
        <>
          <div className="grade">
            <div className="kpi"><small>Tempo médio de separação</small><b>{fmt(i.tempoMedioMin === null ? null : Math.round(i.tempoMedioMin * 10) / 10, " min")}</b><small>{i.concluidas} de {i.requisicoes} requisições concluídas</small></div>
            <div className="kpi"><small>Acuracidade (amostra Anexo A.1)</small><b>{fmt(i.acuracidadeAmostra, "%")}</b><small>Oficial da empresa: {i.acuracidadeEmpresa}%</small></div>
            <div className="kpi"><small>Erros evitados (dupla leitura, RN06)</small><b>{i.errosBarrados}</b><small>leituras erradas barradas</small></div>
            <div className="kpi"><small>Itens não localizados (RN09)</small><b>{i.naoLocalizados}</b><small>{i.contagensAbertas} contagem(ns) aberta(s)</small></div>
            <div className="kpi"><small>Devoluções com requisição (RN10)</small><b>{fmt(i.devolucoesRegistradasPct, "%")}</b><small>{i.devolucoesPendentes} pendente(s)</small></div>
          </div>
          <Card titulo="Ocupação por local">
            {i.ocupacao.map((o) => (
              <div key={o.local} style={{ margin: "10px 0" }}>
                <div className="linha" style={{ justifyContent: "space-between" }}><b>{o.local}</b><span className="mudo num">{o.ocupados} de {o.total} endereços · {o.pct}%</span></div>
                <div className="barra"><i style={{ width: `${o.pct}%` }} /></div>
              </div>
            ))}
          </Card>
        </>
      )}
    </>
  );
}
