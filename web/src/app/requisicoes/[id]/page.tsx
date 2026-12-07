"use client";
import Link from "next/link";
import { use, useState } from "react";
import { Alerta, Card, Carregando, STATUS } from "@/components/ui";
import { api, mensagem, useApi } from "@/lib/cliente";

interface Detalhe {
  id: number; obra: string; status: string;
  itens: { item: string; descricao: string; quantidade: number; separada: number; pulado: boolean }[];
  passo: { item: string; descricao: string; endereco: string; quantidade: number; semSaldo: boolean } | null;
}

// Separação (picking): o sistema indica endereço e quantidade (FIFO); o operador lê endereço e item (RN06).
export default function Separacao({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { dados: r, erro, recarregar } = useApi<Detalhe>(`/api/requisicoes/${id}`);
  const [enderecoLido, setEnderecoLido] = useState("");
  const [itemLido, setItemLido] = useState("");
  const [msg, setMsg] = useState<{ erro?: string; ok?: string }>({});
  const [aceso, setAceso] = useState(false);

  async function acao(corpo: Record<string, unknown>, ok: string) {
    setMsg({});
    try {
      const x = await api<{ luzEnviada: boolean; erroLuz: string | null }>(`/api/requisicoes/${id}/separar`, corpo);
      setMsg({ ok: x.erroLuz ? `${ok} (LED não acendeu: ${x.erroLuz})` : ok });
      setEnderecoLido(""); setItemLido(""); setAceso(corpo.acao === "iniciar");
    } catch (e) { setMsg({ erro: mensagem(e) }); }
    await recarregar();
  }
  const p = r?.passo;
  return (
    <>
      <p><Link href="/requisicoes">← Requisições</Link></p>
      <Carregando dados={r} erro={erro} />
      {r && (
        <>
          <h1>#{r.id} · {r.obra} <span className={`status ${r.status}`}>{STATUS[r.status]}</span></h1>
          <Alerta erro={msg.erro} ok={msg.ok} />
          {p ? (
            <div className="passo">
              <div className="mudo">Próximo passo (FIFO)</div>
              {p.semSaldo ? (
                <>
                  <h2 style={{ color: "var(--vermelho)" }}>{p.item} · {p.descricao}: sem saldo</h2>
                  <p>Não há mais saldo endereçado deste item. Registre como não localizado (RN09).</p>
                  <div className="acoes"><button className="perigo" onClick={() => acao({ acao: "nao_localizado" }, "Item marcado como não localizado.")}>Item não localizado</button></div>
                </>
              ) : (
                <>
                  <div className="endereco">{p.endereco}</div>
                  <div><b>{p.quantidade}</b> un de <b>{p.item}</b> · {p.descricao}</div>
                  <div className="acoes">
                    <button className="neutro" onClick={() => acao({ acao: "iniciar" }, "LED azul piscando no endereço.")}>{aceso ? "Acender de novo" : "Acender LED"}</button>
                    <button className="neutro" onClick={() => acao({ acao: "expirar" }, "Tempo esgotado: LED apagado e tarefa não concluída.")}>Simular 5 min sem confirmação (RN12)</button>
                  </div>
                  <form onSubmit={(e) => { e.preventDefault(); void acao({ acao: "confirmar", enderecoLido, itemLido }, "Separação confirmada (LED verde)."); }}>
                    <div className="linha">
                      <div><label>Leia o endereço</label><input required value={enderecoLido} onChange={(e) => setEnderecoLido(e.target.value)} placeholder="C1-A-02-2" /></div>
                      <div><label>Leia o item</label><input required value={itemLido} onChange={(e) => setItemLido(e.target.value)} placeholder="MT-0115" /></div>
                    </div>
                    <div className="acoes"><button type="submit">Confirmar retirada</button>
                      <button type="button" className="perigo" onClick={() => acao({ acao: "nao_localizado" }, "Item marcado como não localizado.")}>Item não localizado</button></div>
                  </form>
                </>
              )}
            </div>
          ) : <Alerta ok={r.status === "concluida" ? "Requisição concluída." : "Sem passos pendentes nesta requisição."} />}
          <Card titulo="Itens da requisição">
            <div className="rolagem"><table>
              <thead><tr><th>Item</th><th>Descrição</th><th className="num">Pedido</th><th className="num">Separado</th><th /></tr></thead>
              <tbody>{r.itens.map((i) => (
                <tr key={i.item}><td><b>{i.item}</b></td><td>{i.descricao}</td><td className="num">{i.quantidade}</td><td className="num">{i.separada}</td>
                  <td className="mudo">{i.pulado ? "não localizado" : i.separada >= i.quantidade ? "ok" : ""}</td></tr>))}</tbody>
            </table></div>
          </Card>
        </>
      )}
    </>
  );
}
