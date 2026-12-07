// GET /api/saude: confere se a API está no ar, se o banco responde e quais variáveis estão configuradas (sem mostrar valores).
import { db, rota } from "@/lib/api";

export const dynamic = "force-dynamic";

export const GET = rota(async () => {
  const config = {
    supabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabaseServiceRole: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    mqttUrl: process.env.MQTT_URL ?? "(padrão) mqtt://broker.hivemq.com:1883",
    mqttTopicBase: process.env.MQTT_TOPIC_BASE ?? "(padrão) noite/kemia",
  };
  try {
    const locais = await db().select("local");
    return { ok: true, banco: true, locais: locais.length, config };
  } catch (e) {
    return Response.json({ ok: false, banco: false, erro: e instanceof Error ? e.message : String(e), config }, { status: 503 });
  }
});
