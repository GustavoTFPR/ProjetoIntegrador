// Liga as regras de negócio (almox.ts, as mesmas do app, com os mesmos testes) ao banco.
// A API é sem estado: a cada requisição carrega o estado do Postgres, aplica a regra e grava só o que mudou.
import { Almox, ErroRegra, type ComandoLuz, type EnderecoDef, type ItemDef, type Requisicao, type Saldo } from "./almox.ts";
import type { Db, Row } from "./db.ts";

interface Ids {
  itemPorCodigo: Map<string, number>;
  codigoPorItem: Map<number, string>;
  enderecoPorCodigo: Map<string, number>;
  codigoPorEndereco: Map<number, string>;
  reqItem: Map<string, number>;       // "requisicaoId:MT-0001" -> id da linha em requisicao_item
}
interface Base {
  saldos: Map<number, { itemId: number; quantidade: number; entradaEm: number }>;   // por endereco_id
  requisicoes: Map<number, string>;
  classes: Map<string, string>;
  movimentos: number; pendentes: number; contagens: number; erradas: number; naoLocalizados: number;
}
export interface Estado {
  almox: Almox; luz: ComandoLuz[]; ids: Ids; base: Base;
  acuracidadeAmostra: number | null;   // saldo ERP x físico do Anexo A.1 (tabela anexo_a1)
}
export interface Contexto {            // dados que o Almox não guarda e que o banco precisa (leitura errada, não localizado)
  lido?: string; requisicaoId?: number; item?: string; endereco?: string;
}

const num = (v: unknown) => Number(v ?? 0);
const ms = (v: unknown) => (v ? Date.parse(String(v)) : undefined);
const iso = (t: number) => new Date(t).toISOString();

function assinatura(r: Requisicao) {
  return JSON.stringify([r.status, r.iniciadaEm ?? null, r.concluidaEm ?? null, r.itens.map((i) => [i.item, i.separada, i.pulado])]);
}

export async function carregar(db: Db, agora: () => number = Date.now): Promise<Estado> {
  const [itens, enderecos, saldos, reqs, reqItens, devolucoes, pendentes, erradas, naoLoc, anexo, contagens] = await Promise.all([
    db.select("item"), db.select("endereco", { ativo: true }), db.select("saldo"), db.select("requisicao"),
    db.select("requisicao_item"), db.select("movimento", { tipo: "devolucao" }), db.select("devolucao_pendente"),
    db.select("leitura_errada"), db.select("nao_localizado"), db.select("anexo_a1"), db.select("contagem", { saldo_contado: null }),
  ]);

  const ids: Ids = {
    itemPorCodigo: new Map(itens.map((i) => [i.codigo, i.id])),
    codigoPorItem: new Map(itens.map((i) => [i.id, i.codigo])),
    enderecoPorCodigo: new Map(enderecos.map((e) => [e.codigo, e.id])),
    codigoPorEndereco: new Map(enderecos.map((e) => [e.id, e.codigo])),
    reqItem: new Map(reqItens.map((r) => [`${r.requisicao_id}:${itens.find((i) => i.id === r.item_id)?.codigo}`, r.id])),
  };
  const a1 = new Map(anexo.map((a) => [a.codigo, a]));

  const defsItem: ItemDef[] = itens.map((i) => ({
    codigo: i.codigo, descricao: i.descricao, local: a1.get(i.codigo)?.local_origem ?? "",
    erp: num(a1.get(i.codigo)?.saldo_erp), fisico: num(a1.get(i.codigo)?.saldo_fisico),
    consumo: num(i.consumo_anual), valor: num(i.valor_unitario), req: num(i.requisicoes_ano),
    tipo: i.tipo_armazenagem, unidade: i.unidade ?? undefined,
  }));
  const defsEndereco: EnderecoDef[] = enderecos.map((e) => ({
    codigo: e.codigo, tipo: e.tipo, capacidade: num(e.capacidade), distanciaSaidaM: num(e.distancia_saida_m),
    nivel: num(e.nivel), canal: e.led_canal ?? -1,
  }));

  const luz: ComandoLuz[] = [];
  const almox = new Almox(defsItem, defsEndereco, (c) => luz.push(c), agora);

  const saldosAtivos = saldos.filter((s) => num(s.quantidade) > 0);
  almox.saldos = saldosAtivos.map((s): Saldo => ({
    item: ids.codigoPorItem.get(s.item_id)!, endereco: ids.codigoPorEndereco.get(s.endereco_id) ?? "",
    quantidade: num(s.quantidade), entradaEm: ms(s.entrada_em) ?? agora(),
  })).filter((s) => s.endereco);

  almox.requisicoes = reqs.sort((a, b) => a.id - b.id).map((r): Requisicao => ({
    id: r.id, obra: r.obra, status: r.status, iniciadaEm: ms(r.iniciada_em), concluidaEm: ms(r.concluida_em),
    itens: reqItens.filter((x) => x.requisicao_id === r.id).sort((a, b) => a.id - b.id).map((x) => ({
      item: ids.codigoPorItem.get(x.item_id)!, quantidade: num(x.quantidade), separada: num(x.quantidade_separada), pulado: !!x.pulado,
    })),
  }));
  almox.movimentos = devolucoes.map((m) => ({
    tipo: "devolucao", item: ids.codigoPorItem.get(m.item_id)!, endereco: ids.codigoPorEndereco.get(m.endereco_id) ?? "",
    quantidade: num(m.quantidade), requisicaoId: m.requisicao_id ?? undefined, em: ms(m.ocorrido_em) ?? 0,
  }));
  almox.pendentes = pendentes.map((p) => ({ item: ids.codigoPorItem.get(p.item_id)!, quantidade: num(p.quantidade), em: ms(p.em) ?? 0 }));
  almox.contagensAbertas = contagens.map((c) => ids.codigoPorEndereco.get(c.endereco_id) ?? "").filter(Boolean);
  almox.leiturasErradas = erradas.length;
  almox.naoLocalizados = naoLoc.length;

  const comAnexo = defsItem.filter((i) => a1.has(i.codigo));
  const acuracidadeAmostra = comAnexo.length ? Math.round((1000 * comAnexo.filter((i) => i.erp === i.fisico).length) / comAnexo.length) / 10 : null;

  const base: Base = {
    saldos: new Map(saldosAtivos.map((s) => [s.endereco_id, { itemId: s.item_id, quantidade: num(s.quantidade), entradaEm: ms(s.entrada_em) ?? 0 }])),
    requisicoes: new Map(almox.requisicoes.map((r) => [r.id, assinatura(r)])),
    classes: new Map([...almox.itens.values()].map((i) => [i.codigo, i.classeGiro + i.classeValor])),
    movimentos: almox.movimentos.length, pendentes: almox.pendentes.length, contagens: almox.contagensAbertas.length,
    erradas: almox.leiturasErradas, naoLocalizados: almox.naoLocalizados,
  };
  // Os itens do banco ainda sem classe (seed) são considerados "mudados": a curva calculada é gravada na 1ª escrita.
  for (const i of itens) if (!i.classe_giro || !i.classe_valor) base.classes.set(i.codigo, "??");
  return { almox, luz, ids, base, acuracidadeAmostra };
}

export async function salvar(db: Db, est: Estado, usuario: string, ctx: Contexto = {}, agora: () => number = Date.now): Promise<void> {
  const { almox, ids, base } = est;

  // 1) itens novos (cadastro) e classes ABC que mudaram (um cadastro novo recalcula a curva de todos)
  for (const it of almox.itens.values()) {
    if (!ids.itemPorCodigo.has(it.codigo)) {
      const [nova] = await db.insert("item", [{
        codigo: it.codigo, descricao: it.descricao, unidade: it.unidade ?? null, tipo_armazenagem: it.tipo,
        valor_unitario: it.valor, consumo_anual: it.consumo, requisicoes_ano: it.req,
        classe_giro: it.classeGiro, classe_valor: it.classeValor,
      }]);
      ids.itemPorCodigo.set(it.codigo, nova.id); ids.codigoPorItem.set(nova.id, it.codigo);
    } else if (base.classes.get(it.codigo) !== it.classeGiro + it.classeValor) {
      await db.update("item", { codigo: it.codigo }, { classe_giro: it.classeGiro, classe_valor: it.classeValor });
    }
  }

  // 2) saldos: um registro por endereço (RN07). Grava o que mudou, apaga o que zerou.
  const finais = new Map<number, { itemId: number; quantidade: number; entradaEm: number }>();
  for (const s of almox.saldos) {
    if (s.quantidade <= 0) continue;
    finais.set(ids.enderecoPorCodigo.get(s.endereco)!, { itemId: ids.itemPorCodigo.get(s.item)!, quantidade: s.quantidade, entradaEm: s.entradaEm });
  }
  for (const [enderecoId, f] of finais) {
    const antes = base.saldos.get(enderecoId);
    if (antes && antes.itemId === f.itemId && antes.quantidade === f.quantidade && antes.entradaEm === f.entradaEm) continue;
    await db.upsert("saldo", [{ item_id: f.itemId, endereco_id: enderecoId, quantidade: f.quantidade, entrada_em: iso(f.entradaEm) }], "endereco_id");
  }
  for (const enderecoId of base.saldos.keys()) if (!finais.has(enderecoId)) await db.delete("saldo", { endereco_id: enderecoId });

  // 3) movimentos novos (entrada, saída, devolução)
  await db.insert("movimento", almox.movimentos.slice(base.movimentos).map((m) => ({
    tipo: m.tipo, item_id: ids.itemPorCodigo.get(m.item), endereco_id: ids.enderecoPorCodigo.get(m.endereco) ?? null,
    quantidade: m.quantidade, requisicao_id: m.requisicaoId ?? null, usuario, ocorrido_em: iso(m.em),
  })));

  // 4) requisições que mudaram (status, tempos, quantidade separada, passos pulados)
  for (const r of almox.requisicoes) {
    if (base.requisicoes.get(r.id) === assinatura(r)) continue;
    await db.update("requisicao", { id: r.id }, {
      status: r.status, iniciada_em: r.iniciadaEm ? iso(r.iniciadaEm) : null, concluida_em: r.concluidaEm ? iso(r.concluidaEm) : null,
    });
    for (const i of r.itens) {
      const linha = ids.reqItem.get(`${r.id}:${i.item}`);
      if (linha !== undefined) await db.update("requisicao_item", { id: linha }, { quantidade_separada: i.separada, pulado: i.pulado });
    }
  }

  // 5) indicadores: leituras erradas (RN06), itens não localizados (RN09), contagens abertas, devoluções pendentes (RN10)
  await db.insert("leitura_errada", Array.from({ length: almox.leiturasErradas - base.erradas }, () => ({ endereco_lido: ctx.lido ?? "?" })));
  await db.insert("nao_localizado", Array.from({ length: almox.naoLocalizados - base.naoLocalizados }, () => ({
    requisicao_id: ctx.requisicaoId ?? null, item_id: ctx.item ? ids.itemPorCodigo.get(ctx.item) ?? null : null,
    endereco_id: ctx.endereco ? ids.enderecoPorCodigo.get(ctx.endereco) ?? null : null,
  })));
  await db.insert("contagem", almox.contagensAbertas.slice(base.contagens).map((codigo) => {
    const id = ids.enderecoPorCodigo.get(codigo)!;
    return { endereco_id: id, saldo_sistema: base.saldos.get(id)?.quantidade ?? 0, saldo_contado: null };
  }));
  await db.insert("devolucao_pendente", almox.pendentes.slice(base.pendentes).map((p) => ({
    item_id: ids.itemPorCodigo.get(p.item), quantidade: p.quantidade, em: iso(p.em || agora()),
  })));
}

// Carrega, aplica a regra e grava. Se a regra barrar (ErroRegra), o que ela já contou (ex.: erro evitado na RN06) é gravado
// e o erro segue para a API responder 422. Qualquer outro erro não grava nada.
export async function operar<T>(db: Db, usuario: string, fn: (a: Almox) => T, ctx: Contexto = {}): Promise<{ resultado: T; luz: ComandoLuz[] }> {
  const est = await carregar(db);
  let resultado!: T;
  let erro: unknown;
  try { resultado = fn(est.almox); } catch (e) { erro = e; }
  if (erro && !(erro instanceof ErroRegra)) throw erro;
  await salvar(db, est, usuario, ctx);
  if (erro) throw erro;
  return { resultado, luz: est.luz };
}

export async function criarRequisicao(db: Db, obra: string, itens: { item: string; quantidade: number }[]): Promise<number> {
  const est = await carregar(db);
  if (!obra.trim()) throw new ErroRegra("REQ", "Informe a obra.");
  if (itens.length === 0) throw new ErroRegra("REQ", "A requisição precisa de pelo menos um item.");
  const vistos = new Set<string>();
  for (const i of itens) {
    est.almox.item(i.item);                                  // RN09: item precisa existir
    if (!(i.quantidade > 0)) throw new ErroRegra("REQ", `Quantidade inválida para ${i.item}.`);
    if (vistos.has(i.item)) throw new ErroRegra("REQ", `${i.item} aparece mais de uma vez.`);
    vistos.add(i.item);
  }
  const [r] = await db.insert("requisicao", [{ obra: obra.trim() }]);
  await db.insert("requisicao_item", itens.map((i) => ({ requisicao_id: r.id, item_id: est.ids.itemPorCodigo.get(i.item), quantidade: i.quantidade })));
  return r.id;
}

export type { Row };
