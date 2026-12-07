"use client";
import { useState } from "react";
import { Alerta, Card, Carregando } from "@/components/ui";
import { api, mensagem, useApi } from "@/lib/cliente";

interface End { codigo: string; tipo: string; capacidade: number; distanciaSaidaM: number; nivel: number; canal: number; item: string | null; descricao: string | null; quantidade: number }

export default function Enderecos() {
  const { dados, erro } = useApi<End[]>("/api/enderecos");
  const [msg, setMsg] = useState<{ erro?: string; ok?: string }>({});
  async function acender(e: End, cor: "azul" | "apagado") {
    try {
      const r = await api<{ ok: boolean; erro?: string }>("/api/luz", { endereco: e.codigo, canal: e.canal, cor, modo: cor === "azul" ? "piscar" : "fixo", timeout_s: cor === "azul" ? 60 : 0 });
      setMsg(r.ok ? { ok: `${cor === "azul" ? "Acendendo" : "Apagando"} ${e.codigo}.` } : { erro: `Comando não enviado: ${r.erro ?? "sem resposta do broker"}` });
    } catch (er) { setMsg({ erro: mensagem(er) }); }
  }
  return (
    <>
      <h1>Endereços</h1>
      <p>Padrão LOCAL-RUA-PRATELEIRA-NÍVEL (RN01). Um único item por endereço (RN07).</p>
      <Alerta erro={msg.erro} ok={msg.ok} />
      <Carregando dados={dados} erro={erro} />
      {dados && (
        <Card>
          <div className="rolagem"><table>
            <thead><tr><th>Endereço</th><th>Tipo</th><th className="num">Capacidade</th><th className="num">Saída (m)</th><th>Item guardado</th><th>LED</th><th /></tr></thead>
            <tbody>{dados.map((e) => (
              <tr key={e.codigo}>
                <td><b>{e.codigo}</b></td><td className="mudo">{e.tipo.replace("_", " ")}</td><td className="num">{e.capacidade}</td><td className="num">{e.distanciaSaidaM}</td>
                <td>{e.item ? <>{e.item} · {e.descricao} <span className="mudo">({e.quantidade})</span></> : <span className="mudo">livre</span>}</td>
                <td className="mudo">{e.canal >= 0 ? `canal ${e.canal}` : "—"}</td>
                <td>{e.canal >= 0 && <div className="acoes" style={{ margin: 0 }}><button className="neutro" onClick={() => acender(e, "azul")}>Localizar</button><button className="neutro" onClick={() => acender(e, "apagado")}>Apagar</button></div>}</td>
              </tr>))}</tbody>
          </table></div>
        </Card>
      )}
    </>
  );
}
