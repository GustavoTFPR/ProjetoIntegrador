"use client";
import { useState } from "react";
import { Alerta, Card, Carregando } from "@/components/ui";
import { api, mensagem, useApi } from "@/lib/cliente";
import type { ItemVista } from "@/lib/vistas";

interface Passo { endereco: string; disponivel: number; destinada: number }

// Entrada de material (guarda): o sistema indica o endereço (e acende o LED); o operador lê a etiqueta do endereço (RN06).
export default function Guarda() {
  const { dados: itens, erro, recarregar } = useApi<ItemVista[]>("/api/itens");
  const [item, setItem] = useState("");
  const [qtd, setQtd] = useState("1");
  const [plano, setPlano] = useState<Passo[] | null>(null);
  const [atual, setAtual] = useState(0);
  const [lido, setLido] = useState("");
  const [msg, setMsg] = useState<{ erro?: string; ok?: string }>({});
  const [luz, setLuz] = useState<string | null>(null);

  async function sugerir(e: React.FormEvent) {
    e.preventDefault(); setMsg({}); setPlano(null);
    try {
      const r = await api<{ plano: Passo[]; luzEnviada: boolean; erroLuz: string | null }>("/api/guarda/plano", { item, quantidade: Number(qtd) });
      setPlano(r.plano); setAtual(0); setLido("");
      setLuz(r.luzEnviada ? "LED azul piscando no endereço." : r.erroLuz ? `LED não acendeu (${r.erroLuz}). A guarda continua valendo.` : null);
    } catch (er) { setMsg({ erro: mensagem(er) }); }
  }
  async function confirmar(e: React.FormEvent) {
    e.preventDefault(); if (!plano) return;
    const p = plano[atual]; setMsg({});
    try {
      await api("/api/guarda", { item, quantidade: p.destinada, indicado: p.endereco, lido });
      setLido("");
      if (atual + 1 < plano.length) { setAtual(atual + 1); setMsg({ ok: `${p.destinada} un guardadas em ${p.endereco}. Siga para o próximo endereço.` }); }
      else { setPlano(null); setMsg({ ok: `Entrada concluída: ${p.destinada} un em ${p.endereco} (LED verde).` }); }
      await recarregar();
    } catch (er) { setMsg({ erro: mensagem(er) }); }
  }
  const p = plano?.[atual];
  return (
    <>
      <h1>Entrada de material</h1>
      <p>Guarda guiada: endereço sugerido pela curva ABC, tipo de armazenagem e capacidade.</p>
      <Carregando dados={itens} erro={erro} />
      <Card>
        <form onSubmit={sugerir}>
          <div className="linha">
            <div style={{ flex: "3 1 260px" }}><label>Item</label>
              <select required value={item} onChange={(e) => { setItem(e.target.value); setPlano(null); }}>
                <option value="">Selecione…</option>
                {(itens ?? []).map((i) => <option key={i.codigo} value={i.codigo}>{i.codigo} · {i.descricao} (giro {i.classeGiro})</option>)}
              </select></div>
            <div><label>Quantidade</label><input required inputMode="numeric" value={qtd} onChange={(e) => setQtd(e.target.value)} /></div>
            <div><button type="submit">Sugerir endereço</button></div>
          </div>
        </form>
      </Card>
      <Alerta erro={msg.erro} ok={msg.ok} />
      {plano && p && (
        <div className="passo">
          <div className="mudo">Passo {atual + 1} de {plano.length} · guardar {p.destinada} un de {item}</div>
          <div className="endereco">{p.endereco}</div>
          {luz && <div className="mudo">{luz}</div>}
          <form onSubmit={confirmar}>
            <label>Leia a etiqueta do endereço (dupla leitura, RN06)</label>
            <input required autoFocus value={lido} onChange={(e) => setLido(e.target.value)} placeholder="ex.: C1-A-01-2" />
            <div className="acoes"><button type="submit">Confirmar guarda</button><button type="button" className="neutro" onClick={() => setPlano(null)}>Cancelar</button></div>
          </form>
        </div>
      )}
    </>
  );
}
