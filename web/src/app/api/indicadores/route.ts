// GET /api/indicadores -> números do painel (tempo médio, acuracidade, erros barrados, devoluções, ocupação)
import { carregar } from "@/lib/repo";
import { db, rota } from "@/lib/api";

export const dynamic = "force-dynamic";

export const GET = rota(async () => {
  const est = await carregar(db());
  const i = est.almox.indicadores();
  // acuracidade da amostra vem do Anexo A.1 (tabela anexo_a1); item cadastrado depois não entra nessa conta
  return { ...i, acuracidadeAmostra: est.acuracidadeAmostra, contagensAbertas: est.almox.contagensAbertas.length, devolucoesPendentes: est.almox.pendentes.length };
});
