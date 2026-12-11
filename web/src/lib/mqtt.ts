// Publica o comando de luz no broker MQTT: noite/kemia/endereco/{codigo}/cmd
// Payload: {"cor":"azul","modo":"piscar","timeout_s":300,"canal":3}
import mqtt from "mqtt";
import type { ComandoLuz } from "./almox.ts";

const BASE = process.env.MQTT_TOPIC_BASE ?? "noite/kemia";

export async function publicarLuz(comandos: ComandoLuz[]): Promise<{ enviados: number; erro?: string }> {
  const validos = comandos.filter((c) => c.canal >= 0);      // endereço sem LED na maquete não manda nada
  if (validos.length === 0) return { enviados: 0 };
  try {
    const cliente = await mqtt.connectAsync(process.env.MQTT_URL ?? "mqtt://broker.hivemq.com:1883", { connectTimeout: 5000 });
    try {
      for (const c of validos) {
        await cliente.publishAsync(`${BASE}/endereco/${c.endereco}/cmd`, JSON.stringify({ cor: c.cor, modo: c.modo, timeout_s: c.timeout_s, canal: c.canal }));
      }
    } finally {
      await cliente.endAsync();
    }
    return { enviados: validos.length };
  } catch (e) {
    // A rede/broker pode falhar (ex.: bloqueio de TCP). A operação no banco continua valendo.
    const msg = e instanceof Error ? e.message : String(e);
    return { enviados: 0, erro: `Broker MQTT não respondeu (${msg}). Se a rede bloqueia a porta do MQTT (comum em escola e empresa), use o roteador do celular ou a API publicada na Vercel.` };
  }
}
