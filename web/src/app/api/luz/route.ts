// POST /api/luz {endereco, cor, modo, timeout_s, canal}  (usado pelo app mobile)
// Publica em noite/kemia/endereco/{codigo}/cmd. Mesmo contrato de api-exemplo/luz-route.ts.
import { ErroEntrada, corpo, rota } from "@/lib/api";
import { publicarLuz } from "@/lib/mqtt";

export const dynamic = "force-dynamic";

const COR_VALIDA = ["azul", "verde", "vermelho", "apagado"];
const MODO_VALIDO = ["fixo", "piscar"];

export const OPTIONS = () => new Response(null, { status: 204 });

export const POST = rota(async (req: Request) => {
  const c = await corpo(req);
  const { endereco, cor, modo, canal } = c as { endereco?: string; cor?: string; modo?: string; canal?: number };
  const timeout_s = c.timeout_s === undefined ? 0 : Number(c.timeout_s);
  if (typeof endereco !== "string" || !/^(C[1-4]|FAB|PAT)-[A-Z]-\d{2}-\d$/.test(endereco) || !COR_VALIDA.includes(String(cor)) ||
      !MODO_VALIDO.includes(String(modo)) || !Number.isInteger(canal) || !Number.isFinite(timeout_s) || timeout_s < 0) {
    throw new ErroEntrada("Comando de luz inválido.");
  }
  const r = await publicarLuz([{ endereco, canal: canal as number, cor: cor as "azul", modo: modo as "fixo", timeout_s }]);
  return Response.json({ ok: r.enviados > 0, ...r }, { status: r.erro ? 502 : 200 });
});
