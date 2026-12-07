// POST /api/devolucao {acao, ...}  (RN10: devolução sempre ligada a uma requisição)
//   acao "plano"    {requisicaoId, item, quantidade}                 -> endereço(s) sugerido(s) + LED azul
//   acao "guardar"  {requisicaoId, item, quantidade, indicado, lido} -> confirma a guarda da devolução (dupla leitura, RN06)
//   acao "pendente" {item, quantidade}                               -> sem requisição de origem: não volta ao saldo
import { ErroEntrada, corpo, executar, numero, rota, texto } from "@/lib/api";
import { ErroRegra, type Almox } from "@/lib/almox";

export const dynamic = "force-dynamic";

function conferirOrigem(a: Almox, requisicaoId: number, item: string, quantidade: number) {
  const max = a.devolucaoPossivel(requisicaoId, item);
  if (max <= 0) throw new ErroRegra("RN10", `${item} não foi separado nesta requisição (ou já foi devolvido).`);
  if (quantidade > max) throw new ErroRegra("RN10", `Só ${max} un de ${item} podem ser devolvidas desta requisição.`);
}

export const POST = rota(async (req: Request) => {
  const c = await corpo(req);
  const acao = texto(c, "acao"), item = texto(c, "item").toUpperCase(), quantidade = numero(c, "quantidade");
  if (acao === "pendente") {
    await executar(req, (a) => a.registrarPendente(item, quantidade));
    return { ok: true, aviso: `RN10 · ${quantidade} un de ${item} ficam em "devolução pendente" e não voltam ao saldo até vincular a requisição.` };
  }
  const requisicaoId = numero(c, "requisicaoId", { inteiro: true });
  if (acao === "plano") {
    const { resultado, mqtt } = await executar(req, (a) => {
      conferirOrigem(a, requisicaoId, item, quantidade);
      const plano = a.planoGuarda(item, quantidade);
      a.indicarLuz(plano[0].endereco);
      return { plano };
    });
    return { ...resultado, luzEnviada: mqtt.enviados > 0, erroLuz: mqtt.erro ?? null };
  }
  if (acao === "guardar") {
    const indicado = texto(c, "indicado").toUpperCase(), lido = texto(c, "lido").toUpperCase();
    const { mqtt } = await executar(req, (a) => {
      conferirOrigem(a, requisicaoId, item, quantidade);
      a.guardar({ item, quantidade, indicado, lido, tipo: "devolucao", requisicaoId });
    }, { lido });
    return { ok: true, luzEnviada: mqtt.enviados > 0, erroLuz: mqtt.erro ?? null };
  }
  throw new ErroEntrada('Campo "acao" deve ser plano, guardar ou pendente.');
});
