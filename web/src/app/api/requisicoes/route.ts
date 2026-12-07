// GET  /api/requisicoes -> lista com progresso
// POST /api/requisicoes {obra, itens:[{item, quantidade}]} -> cria requisição (RN09: toda saída parte de uma requisição)
import { carregar, criarRequisicao } from "@/lib/repo";
import { ErroEntrada, corpo, db, rota, texto } from "@/lib/api";

export const dynamic = "force-dynamic";

export const GET = rota(async () => {
  const a = (await carregar(db())).almox;
  return a.requisicoes.map((r) => ({
    id: r.id, obra: r.obra, status: r.status,
    itens: r.itens.map((i) => ({ ...i, descricao: a.item(i.item).descricao })),
    pedido: r.itens.reduce((t, i) => t + i.quantidade, 0), separado: r.itens.reduce((t, i) => t + i.separada, 0),
    iniciadaEm: r.iniciadaEm ?? null, concluidaEm: r.concluidaEm ?? null,
  })).reverse();
});

export const POST = rota(async (req: Request) => {
  const c = await corpo(req);
  if (!Array.isArray(c.itens)) throw new ErroEntrada('Campo "itens" deve ser uma lista.');
  const itens = c.itens.map((i: unknown) => {
    const x = (i ?? {}) as Record<string, unknown>;
    return { item: String(x.item ?? "").trim().toUpperCase(), quantidade: Number(x.quantidade) };
  });
  const id = await criarRequisicao(db(), texto(c, "obra"), itens);
  return Response.json({ id }, { status: 201 });
});
