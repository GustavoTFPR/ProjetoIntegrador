// GET  /api/itens  -> lista com curva ABC (giro e valor) e saldo por endereço
// POST /api/itens  -> cadastra item (valida MT-xxxx, repetido, descrição) e recalcula a curva ABC de todos
import { carregar } from "@/lib/repo";
import { ErroEntrada, corpo, db, executar, numero, rota, texto } from "@/lib/api";
import { itensComSaldo } from "@/lib/vistas";
import type { TipoArmazenagem } from "@/lib/endereco";

export const dynamic = "force-dynamic";
const TIPOS = ["prateleira", "rack_barras", "piso", "externo_coberto"];

export const GET = rota(async () => itensComSaldo((await carregar(db())).almox));

export const POST = rota(async (req: Request) => {
  const c = await corpo(req);
  const tipo = texto(c, "tipo");
  if (!TIPOS.includes(tipo)) throw new ErroEntrada(`Campo "tipo" deve ser um de: ${TIPOS.join(", ")}.`);
  const { resultado } = await executar(req, (a) => a.cadastrarItem({
    codigo: texto(c, "codigo"), descricao: typeof c.descricao === "string" ? c.descricao : "", local: "",
    erp: 0, fisico: 0, consumo: numero(c, "consumo"), valor: numero(c, "valor"), req: numero(c, "req", { inteiro: true }),
    tipo: tipo as TipoArmazenagem, unidade: typeof c.unidade === "string" && c.unidade.trim() ? c.unidade.trim() : "un",
  }));
  return Response.json({ item: resultado }, { status: 201 });
});
