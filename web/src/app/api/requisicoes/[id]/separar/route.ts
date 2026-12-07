// POST /api/requisicoes/{id}/separar {acao, ...}
//   acao "iniciar"         -> acende o LED azul do próximo endereço (FIFO)
//   acao "confirmar"       -> {enderecoLido, itemLido}: dupla leitura (RN06), baixa o saldo e registra a saída com a requisição (RN09)
//   acao "nao_localizado"  -> RN09: pula o passo, abre contagem do endereço e conta no indicador
//   acao "expirar"         -> RN12: 5 min sem confirmação, apaga o LED e marca como não concluída
import { ErroEntrada, corpo, executar, idDe, rota, texto } from "@/lib/api";
import { ErroRegra } from "@/lib/almox";
import type { Contexto } from "@/lib/repo";

export const dynamic = "force-dynamic";

export const POST = rota(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const id = idDe((await params).id);
  const c = await corpo(req);
  const acao = texto(c, "acao");
  const ctx: Contexto = { requisicaoId: id };
  const { resultado, mqtt } = await executar(req, (a) => {
    const passo = a.proximoPasso(id);
    if (!passo) throw new ErroRegra("REQ", "Esta requisição não tem mais passos a separar.");
    ctx.item = passo.reqItem.item; ctx.endereco = passo.endereco || undefined;
    switch (acao) {
      case "iniciar":
        if (passo.endereco === "") throw new ErroRegra("RN09", `Sem saldo de ${passo.reqItem.item}. Use "item não localizado".`);
        a.iniciarPasso(id, passo); return { passo };
      case "confirmar": {
        const enderecoLido = texto(c, "enderecoLido").toUpperCase(), itemLido = texto(c, "itemLido").toUpperCase();
        ctx.lido = enderecoLido !== passo.endereco ? enderecoLido : itemLido;     // o que foi lido errado
        a.confirmarPasso(id, passo, enderecoLido, itemLido); return { passo };
      }
      case "nao_localizado": a.naoLocalizado(id, passo.reqItem, passo.endereco || undefined); return { passo };
      case "expirar": a.expirar(id, passo.endereco); return { passo };
      default: throw new ErroEntrada('Campo "acao" deve ser iniciar, confirmar, nao_localizado ou expirar.');
    }
  }, ctx);
  return { ok: true, passo: resultado.passo, luzEnviada: mqtt.enviados > 0, erroLuz: mqtt.erro ?? null };
});
