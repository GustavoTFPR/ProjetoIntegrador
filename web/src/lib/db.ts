// Acesso ao banco em uma interface mínima, para a regra de negócio (repo.ts) não depender do Supabase
// e poder ser testada com um banco em memória (test/memdb.ts).
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type Row = Record<string, any>;
export type Filtro = Record<string, string | number | boolean | null>;

export interface Db {
  select(tabela: string, filtro?: Filtro): Promise<Row[]>;
  insert(tabela: string, linhas: Row[]): Promise<Row[]>;
  update(tabela: string, filtro: Filtro, valores: Row): Promise<void>;
  upsert(tabela: string, linhas: Row[], conflito: string): Promise<void>;
  delete(tabela: string, filtro: Filtro): Promise<void>;
}

let cliente: SupabaseClient | null = null;
function supabase(): SupabaseClient {
  if (cliente) return cliente;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) throw new Error("Banco não configurado: defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.");
  // A chave service_role só existe no servidor (API). Nunca vai para o navegador nem para o app.
  cliente = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
  return cliente;
}

function checar<T>(r: { data: T; error: { message: string } | null }, onde: string): T {
  if (r.error) throw new Error(`Supabase (${onde}): ${r.error.message}`);
  return r.data;
}

export function supabaseDb(): Db {
  return {
    async select(tabela, filtro = {}) {
      const saida: Row[] = [];
      for (let de = 0; ; de += 1000) {                    // o Supabase devolve no máximo 1000 linhas por consulta
        let q = supabase().from(tabela).select("*").range(de, de + 999);
        for (const [k, v] of Object.entries(filtro)) q = v === null ? q.is(k, null) : q.eq(k, v);
        const lote = checar(await q, `select ${tabela}`) as Row[];
        saida.push(...lote);
        if (lote.length < 1000) return saida;
      }
    },
    async insert(tabela, linhas) {
      if (linhas.length === 0) return [];
      return checar(await supabase().from(tabela).insert(linhas).select(), `insert ${tabela}`) as Row[];
    },
    async update(tabela, filtro, valores) {
      let q = supabase().from(tabela).update(valores);
      for (const [k, v] of Object.entries(filtro)) q = v === null ? q.is(k, null) : q.eq(k, v);
      checar(await q, `update ${tabela}`);
    },
    async upsert(tabela, linhas, conflito) {
      if (linhas.length === 0) return;
      checar(await supabase().from(tabela).upsert(linhas, { onConflict: conflito }), `upsert ${tabela}`);
    },
    async delete(tabela, filtro) {
      let q = supabase().from(tabela).delete();
      for (const [k, v] of Object.entries(filtro)) q = v === null ? q.is(k, null) : q.eq(k, v);
      checar(await q, `delete ${tabela}`);
    },
  };
}
