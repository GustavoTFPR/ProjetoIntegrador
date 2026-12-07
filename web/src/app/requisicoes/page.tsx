"use client";
import Link from "next/link";
import { useState } from "react";
import { Alerta, Card, Carregando, STATUS } from "@/components/ui";
import { api, mensagem, useApi } from "@/lib/cliente";
import type { ItemVista } from "@/lib/vistas";

interface Req { id: number; obra: string; status: string; pedido: number; separado: number; itens: { item: string; descricao: string; quantidade: number; separada: number }[] }

// Saída de material: toda baixa parte de uma requisição (RN09).
export default function Requisicoes() {
  const { dados, erro, recarregar } = useApi<Req[]>("/api/requisicoes");
  const { dados: itens } = useApi<ItemVista[]>("/api/itens");
  const [obra, setObra] = useState("");
  const [linhas, setLinhas] = useState([{ item: "", quantidade: "1" }]);
  const [msg, setMsg] = useState<{ erro?: string; ok?: string }>({});

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    try {
      const r = await api<{ id: number }>("/api/requisicoes", { obra, itens: linhas.filter((l) => l.item).map((l) => ({ item: l.item, quantidade: Number(l.quantidade) })) });
      setMsg({ ok: `Requisição #${r.id} criada.` }); setObra(""); setLinhas([{ item: "", quantidade: "1" }]); await recarregar();
    } catch (er) { setMsg({ erro: mensagem(er) }); }
  }
  const mudar = (i: number, k: "item" | "quantidade", v: string) => setLinhas(linhas.map((l, j) => (j === i ? { ...l, [k]: v } : l)));
  return (
    <>
      <h1>Saída de material</h1>
      <p>Requisições de obra. A separação segue FIFO e exige dupla leitura.</p>
      <Card titulo="Nova requisição">
        <form onSubmit={criar}>
          <label>Obra</label><input required value={obra} onChange={(e) => setObra(e.target.value)} placeholder="ex.: ETE Nova Friburgo" />
          {linhas.map((l, i) => (
            <div className="linha" key={i}>
              <div style={{ flex: "3 1 260px" }}><label>Item</label>
                <select value={l.item} onChange={(e) => mudar(i, "item", e.target.value)}>
                  <option value="">Selecione…</option>{(itens ?? []).map((it) => <option key={it.codigo} value={it.codigo}>{it.codigo} · {it.descricao} (saldo {it.saldo})</option>)}
                </select></div>
              <div><label>Quantidade</label><input inputMode="numeric" value={l.quantidade} onChange={(e) => mudar(i, "quantidade", e.target.value)} /></div>
            </div>
          ))}
          <Alerta erro={msg.erro} ok={msg.ok} />
          <div className="acoes"><button type="button" className="neutro" onClick={() => setLinhas([...linhas, { item: "", quantidade: "1" }])}>+ item</button><button type="submit">Criar requisição</button></div>
        </form>
      </Card>
      <Carregando dados={dados} erro={erro} />
      {dados && (
        <Card titulo="Requisições">
          <div className="rolagem"><table>
            <thead><tr><th>#</th><th>Obra</th><th>Status</th><th className="num">Separado</th><th /></tr></thead>
            <tbody>{dados.map((r) => (
              <tr key={r.id}>
                <td>{r.id}</td><td>{r.obra}<div className="mudo">{r.itens.map((i) => `${i.item} ×${i.quantidade}`).join(" · ")}</div></td>
                <td><span className={`status ${r.status}`}>{STATUS[r.status]}</span></td>
                <td className="num">{r.separado} / {r.pedido}</td>
                <td><Link className="botao" href={`/requisicoes/${r.id}`}>{r.status === "concluida" ? "Ver" : "Separar"}</Link></td>
              </tr>))}
              {dados.length === 0 && <tr><td colSpan={5} className="mudo">Nenhuma requisição.</td></tr>}</tbody>
          </table></div>
        </Card>
      )}
    </>
  );
}
