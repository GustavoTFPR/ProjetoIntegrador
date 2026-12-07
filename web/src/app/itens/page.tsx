"use client";
import { useState } from "react";
import { Alerta, Card, Carregando, Classe } from "@/components/ui";
import { api, mensagem, useApi } from "@/lib/cliente";
import type { ItemVista } from "@/lib/vistas";

const TIPOS = [["prateleira", "Prateleira"], ["rack_barras", "Rack de barras"], ["piso", "Piso"], ["externo_coberto", "Externo coberto"]];
const VAZIO = { codigo: "", descricao: "", unidade: "un", tipo: "prateleira", valor: "", consumo: "", req: "" };

export default function Itens() {
  const { dados, erro, recarregar } = useApi<ItemVista[]>("/api/itens");
  const [filtro, setFiltro] = useState("");
  const [f, setF] = useState(VAZIO);
  const [msg, setMsg] = useState<{ erro?: string; ok?: string }>({});
  const set = (k: keyof typeof VAZIO) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  async function cadastrar(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("/api/itens", { ...f, valor: Number(f.valor.replace(",", ".")), consumo: Number(f.consumo.replace(",", ".")), req: Number(f.req) });
      setMsg({ ok: `${f.codigo.toUpperCase()} cadastrado. A curva ABC foi recalculada para todos os itens.` }); setF(VAZIO); await recarregar();
    } catch (er) { setMsg({ erro: mensagem(er) }); }
  }
  const lista = (dados ?? []).filter((i) => (i.codigo + i.descricao).toLowerCase().includes(filtro.toLowerCase()));

  return (
    <>
      <h1>Itens do estoque</h1>
      <p>Curva ABC por giro (onde guardar) e por valor (quando contar).</p>
      <Card titulo="Cadastrar item">
        <form onSubmit={cadastrar}>
          <div className="linha">
            <div><label>Código MT</label><input required placeholder="MT-0301" value={f.codigo} onChange={set("codigo")} /></div>
            <div style={{ flex: "3 1 260px" }}><label>Descrição</label><input required value={f.descricao} onChange={set("descricao")} /></div>
            <div><label>Unidade</label><input value={f.unidade} onChange={set("unidade")} /></div>
          </div>
          <div className="linha">
            <div><label>Tipo de armazenagem (RN02)</label><select value={f.tipo} onChange={set("tipo")}>{TIPOS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></div>
            <div><label>Valor unitário (R$)</label><input required inputMode="decimal" value={f.valor} onChange={set("valor")} /></div>
            <div><label>Consumo anual</label><input required inputMode="decimal" value={f.consumo} onChange={set("consumo")} /></div>
            <div><label>Requisições por ano</label><input required inputMode="numeric" value={f.req} onChange={set("req")} /></div>
          </div>
          <Alerta erro={msg.erro} ok={msg.ok} />
          <div className="acoes"><button type="submit">Cadastrar</button></div>
        </form>
      </Card>
      <Card>
        <label>Buscar por código ou descrição</label>
        <input value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="ex.: parafuso" />
        <Carregando dados={dados} erro={erro} />
        {dados && (
          <div className="rolagem" style={{ marginTop: 12 }}>
            <table>
              <thead><tr><th>Código</th><th>Descrição</th><th>Armazenagem</th><th>Giro</th><th>Valor</th><th className="num">Saldo</th><th>Endereços</th></tr></thead>
              <tbody>
                {lista.map((i) => (
                  <tr key={i.codigo}>
                    <td><b>{i.codigo}</b></td><td>{i.descricao}</td><td className="mudo">{i.tipo.replace("_", " ")}</td>
                    <td><Classe c={i.classeGiro} /></td><td><Classe c={i.classeValor} /></td>
                    <td className="num">{i.saldo} <span className="mudo">{i.unidade}</span></td>
                    <td className="mudo">{i.enderecos.map((e) => `${e.endereco} (${e.quantidade})`).join(", ") || "—"}</td>
                  </tr>
                ))}
                {lista.length === 0 && <tr><td colSpan={7} className="mudo">Nenhum item encontrado.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
