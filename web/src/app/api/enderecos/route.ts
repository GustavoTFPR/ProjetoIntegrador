// GET /api/enderecos -> endereços da maquete com o item guardado em cada um (RN07: um item por endereço)
import { carregar } from "@/lib/repo";
import { db, rota } from "@/lib/api";

export const dynamic = "force-dynamic";

export const GET = rota(async () => {
  const a = (await carregar(db())).almox;
  return [...a.enderecos.values()].map((e) => {
    const s = a.saldoEm(e.codigo);
    return { ...e, item: s?.item ?? null, descricao: s ? a.item(s.item).descricao : null, quantidade: s?.quantidade ?? 0 };
  });
});
