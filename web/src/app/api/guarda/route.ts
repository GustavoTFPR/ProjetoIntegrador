// POST /api/guarda {item, quantidade, indicado, lido} -> confirma a guarda com dupla leitura (RN06) e valida RN02, RN07, RN08
import { corpo, executar, numero, rota, texto } from "@/lib/api";

export const dynamic = "force-dynamic";

export const POST = rota(async (req: Request) => {
  const c = await corpo(req);
  const item = texto(c, "item").toUpperCase(), indicado = texto(c, "indicado").toUpperCase(), lido = texto(c, "lido").toUpperCase();
  const quantidade = numero(c, "quantidade");
  const { mqtt } = await executar(req, (a) => a.guardar({ item, quantidade, indicado, lido }), { lido });
  return { ok: true, luzEnviada: mqtt.enviados > 0, erroLuz: mqtt.erro ?? null };
});
