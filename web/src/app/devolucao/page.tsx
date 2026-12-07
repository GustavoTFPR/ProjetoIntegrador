"use client";
import { useState } from "react";
import { Alerta, Card, Carregando } from "@/components/ui";
import { api, mensagem, useApi } from "@/lib/cliente";

interface Req { id: number; obra: string; itens: { item: string; descricao: string; separada: number }[] }
interface Passo { endereco: string; destinada: number }

// Devolução de obra (RN10): sempre ligada a uma requisição. Sem origem, fica pendente e não volta ao saldo.
export default function Devolucao() {
  const { dados, erro } = useApi<Req[]>("/api/requisicoes");
  const [reqId, setReqId] = useState("");
  const [item, setItem] = useState("");
  const [qtd, setQtd] = useState("1");
  const [plano, setPlano] = useState<Passo[] | null>(null);
  const [atual, setAtual] = useState(0);
  const [lido, setLido] = useState("");
  const [msg, setMsg] = useState<{ erro?: string; ok?: string }>({});

  const req = dados?.find((r) => String(r.id) === reqId);
  const separados = req?.itens.filter((i) => i.separada > 0) ?? [];

  async function planejar(e: React.FormEvent) {
    e.preventDefault(); setMsg({}); setPlano(null);
    try {
      const r = await api<{ plano: Passo[] }>("/api/devolucao", { acao: "plano", requisicaoId: Number(reqId), item, quantidade: Number(qtd) });
      setPlano(r.plano); setAtual(0); setLido("");
    } catch (er) { setMsg({ erro: mensagem(er) }); }
  }
  async function guardar(e: React.FormEvent) {
    e.preventDefault(); if (!plano) return; setMsg({});
    const p = plano[atual];
    try {
      await api("/api/devolucao", { acao: "guardar", requisicaoId: Number(reqId), item, quantidade: p.destinada, indicado: p.endereco, lido });
      setLido("");
      if (atual + 1 < plano.length) { setAtual(atual + 1); setMsg({ ok: `Devolvidas ${p.destinada} un em ${p.endereco}. Siga para o próximo endereço.` }); }
      else { setPlano(null); setMsg({ ok: `Devolução guardada em ${p.endereco}.` }); }
    } catch (er) { setMsg({ erro: mensagem(er) }); }
  }
  async function pendente() {
    setMsg({});
    try { const r = await api<{ aviso: string }>("/api/devolucao", { acao: "pendente", item, quantidade: Number(qtd) }); setMsg({ ok: r.aviso }); }
    catch (er) { setMsg({ erro: mensagem(er) }); }
  }
  const p = plano?.[atual];
  return (
    <>
      <h1>Devolução de obra</h1>
      <p>Só volta ao saldo o que foi separado em uma requisição (RN10).</p>
      <Carregando dados={dados} erro={erro} />
      <Card>
        <form onSubmit={planejar}>
          <div className="linha">
            <div><label>Requisição de origem</label>
              <select value={reqId} onChange={(e) => { setReqId(e.target.value); setItem(""); setPlano(null); }}>
                <option value="">Sem requisição (pendente)</option>
                {(dados ?? []).filter((r) => r.itens.some((i) => i.separada > 0)).map((r) => <option key={r.id} value={r.id}>#{r.id} · {r.obra}</option>)}
              </select></div>
            <div style={{ flex: "3 1 260px" }}><label>Item devolvido</label>
              {reqId
                ? <select required value={item} onChange={(e) => setItem(e.target.value)}><option value="">Selecione…</option>{separados.map((i) => <option key={i.item} value={i.item}>{i.item} · {i.descricao} (separado {i.separada})</option>)}</select>
                : <input required value={item} onChange={(e) => setItem(e.target.value.toUpperCase())} placeholder="MT-0263" />}</div>
            <div><label>Quantidade</label><input required inputMode="numeric" value={qtd} onChange={(e) => setQtd(e.target.value)} /></div>
          </div>
          <div className="acoes">
            {reqId ? <button type="submit">Sugerir endereço</button> : <button type="button" className="perigo" disabled={!item} onClick={pendente}>Marcar devolução pendente</button>}
          </div>
        </form>
      </Card>
      <Alerta erro={msg.erro} ok={msg.ok} />
      {plano && p && (
        <div className="passo">
          <div className="mudo">Passo {atual + 1} de {plano.length} · guardar {p.destinada} un de {item}</div>
          <div className="endereco">{p.endereco}</div>
          <form onSubmit={guardar}>
            <label>Leia a etiqueta do endereço (RN06)</label>
            <input required autoFocus value={lido} onChange={(e) => setLido(e.target.value)} placeholder={p.endereco} />
            <div className="acoes"><button type="submit">Confirmar devolução</button><button type="button" className="neutro" onClick={() => setPlano(null)}>Cancelar</button></div>
          </form>
        </div>
      )}
    </>
  );
}
