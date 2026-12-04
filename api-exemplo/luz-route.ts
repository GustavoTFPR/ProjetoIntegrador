// Copie para app/api/luz/route.ts no projeto Next.js (npm i mqtt).
// O app mobile faz POST aqui; a API publica em noite/kemia/endereco/{codigo}/cmd (broker HiveMQ ou Mosquitto).
import mqtt from "mqtt";

const BASE = process.env.MQTT_TOPIC_BASE ?? "noite/kemia";
const COR_VALIDA = ["azul", "verde", "vermelho", "apagado"];

export async function POST(req: Request) {
  const c = await req.json();
  if (!/^(C[1-4]|FAB|PAT)-[A-Z]-\d{2}-\d$/.test(c.endereco) || !COR_VALIDA.includes(c.cor) || !Number.isInteger(c.canal))
    return Response.json({ erro: "comando inválido" }, { status: 400 });
  const cliente = await mqtt.connectAsync(process.env.MQTT_URL ?? "mqtt://broker.hivemq.com:1883");
  await cliente.publishAsync(`${BASE}/endereco/${c.endereco}/cmd`, JSON.stringify({ cor: c.cor, modo: c.modo, timeout_s: c.timeout_s, canal: c.canal }));
  await cliente.endAsync();
  return Response.json({ ok: true });
}
