// GET /api/requisicoes/{id} -> requisição + próximo passo da separação (FIFO, RN07)
import { carregar } from "@/lib/repo";
import { db, idDe, rota } from "@/lib/api";

export const dynamic = "force-dynamic";

export const GET = rota(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const id = idDe((await params).id);
  const a = (await carregar(db())).almox;
  const r = a.req(id);
  const passo = a.proximoPasso(id);
  return {
    id: r.id, obra: r.obra, status: r.status, iniciadaEm: r.iniciadaEm ?? null, concluidaEm: r.concluidaEm ?? null,
    itens: r.itens.map((i) => ({ ...i, descricao: a.item(i.item).descricao, devolvivel: a.devolucaoPossivel(r.id, i.item) })),
    passo: passo && { item: passo.reqItem.item, descricao: a.item(passo.reqItem.item).descricao, endereco: passo.endereco, quantidade: passo.quantidade, semSaldo: passo.endereco === "" },
  };
});
