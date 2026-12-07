// POST /api/guarda/plano {item, quantidade} -> endereço(s) sugerido(s) (RN02, RN03, RN07, RN08) e acende o LED do primeiro (azul piscando)
import { corpo, executar, numero, rota, texto } from "@/lib/api";

export const dynamic = "force-dynamic";

export const POST = rota(async (req: Request) => {
  const c = await corpo(req);
  const item = texto(c, "item").toUpperCase(), quantidade = numero(c, "quantidade");
  const { resultado, mqtt } = await executar(req, (a) => {
    const plano = a.planoGuarda(item, quantidade);
    a.indicarLuz(plano[0].endereco);
    return { plano, item: a.item(item) };
  });
  return { ...resultado, luzEnviada: mqtt.enviados > 0, erroLuz: mqtt.erro ?? null };
});
