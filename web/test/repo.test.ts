// A API é sem estado: cada operação recarrega o banco. Estes testes confirmam que as regras (RN01 a RN12)
// continuam valendo depois de gravar e reler do banco, que é o que acontece na Vercel.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ErroRegra } from "../src/lib/almox.ts";
import { carregar, criarRequisicao, operar } from "../src/lib/repo.ts";
import { MemDb } from "./memdb.ts";

const anexo = JSON.parse(readFileSync(new URL("../../data/anexoA.json", import.meta.url), "utf-8"));
const UNIDADE: Record<string, string> = { "MT-0263": "un", "MT-0115": "peça" };

const MAQUETE = [
  ["C1-A-01-3", "prateleira", 500, 4, 3, 0], ["C1-A-02-3", "prateleira", 500, 8, 3, 1], ["C1-A-03-3", "prateleira", 500, 12, 3, 2],
  ["C1-A-01-2", "prateleira", 500, 4, 2, 3], ["C1-A-02-2", "prateleira", 500, 8, 2, 4], ["C1-A-03-2", "prateleira", 500, 12, 2, 5],
  ["C2-A-01-1", "rack_barras", 200, 6, 1, 6], ["C2-A-02-1", "rack_barras", 200, 12, 1, 7], ["FAB-A-01-1", "piso", 10, 20, 1, null],
  ["PAT-A-01-1", "externo_coberto", 2000, 30, 1, null],
] as const;

async function banco() {
  const db = new MemDb();
  await db.insert("endereco", MAQUETE.map(([codigo, tipo, capacidade, dist, nivel, led_canal]) => ({ codigo, tipo, capacidade, distancia_saida_m: dist, nivel, led_canal, ativo: true })));
  await db.insert("item", anexo.map((a: any) => ({
    codigo: a.codigo, descricao: a.descricao, unidade: UNIDADE[a.codigo] ?? "un", tipo_armazenagem: a.tipo,
    valor_unitario: a.valor, consumo_anual: a.consumo, requisicoes_ano: a.req, classe_giro: null, classe_valor: null,
  })));
  await db.insert("anexo_a1", anexo.map((a: any) => ({ codigo: a.codigo, local_origem: a.local, saldo_erp: a.erp, saldo_fisico: a.fisico })));
  const idItem = (c: string) => db.tabela("item").find((i) => i.codigo === c)!.id;
  const idEnd = (c: string) => db.tabela("endereco").find((e) => e.codigo === c)!.id;
  const h = 3600_000, t = Date.now();
  const saldo = (item: string, end: string, q: number, horas: number) => ({ item_id: idItem(item), endereco_id: idEnd(end), quantidade: q, entrada_em: new Date(t - horas * h).toISOString() });
  await db.insert("saldo", [
    saldo("MT-0115", "C1-A-02-2", 258, 72), saldo("MT-0115", "C1-A-02-3", 40, 10), saldo("MT-0263", "C1-A-01-2", 400, 50),
    saldo("MT-0271", "C1-A-01-3", 162, 40), saldo("MT-0101", "C2-A-01-1", 104, 30), saldo("MT-0161", "C2-A-02-1", 188, 20),
    saldo("MT-0134", "FAB-A-01-1", 8, 15), saldo("MT-0190", "PAT-A-01-1", 1045, 12),
  ]);
  await criarRequisicao(db, "ETE Nova Friburgo", [{ item: "MT-0115", quantidade: 270 }, { item: "MT-0263", quantidade: 100 }, { item: "MT-0101", quantidade: 10 }, { item: "MT-0134", quantidade: 2 }]);
  await criarRequisicao(db, "ETE Petrópolis", [{ item: "MT-0271", quantidade: 30 }, { item: "MT-0161", quantidade: 20 }]);
  return db;
}
const regra = (rn: string) => (e: unknown) => e instanceof ErroRegra && e.rn === rn;
const saldoDe = async (db: MemDb, item: string) => (await carregar(db)).almox.saldoTotal(item);

test("carregar: curva ABC calculada do banco e acuracidade da amostra do Anexo A.1", async () => {
  const est = await carregar(await banco());
  assert.equal(est.almox.item("MT-0263").classeGiro, "A");
  assert.equal(est.almox.item("MT-0263").classeValor, "C");
  assert.equal(est.acuracidadeAmostra, 25);
  assert.equal(est.almox.saldoTotal("MT-0115"), 298);
});

test("gravar classes: a 1ª escrita grava a curva ABC nos itens que ainda estavam sem classe", async () => {
  const db = await banco();
  await operar(db, "123", (a) => a.sugerirGuarda("MT-0250", 10));
  assert.equal(db.tabela("item").find((i) => i.codigo === "MT-0263")!.classe_giro, "A");
  assert.equal(db.tabela("item").find((i) => i.codigo === "MT-0263")!.classe_valor, "C");
});

test("guarda: o saldo e o movimento de entrada persistem e a luz verde sai", async () => {
  const db = await banco();
  const { resultado: ind } = await operar(db, "123", (a) => a.sugerirGuarda("MT-0250", 20));
  const { luz } = await operar(db, "123", (a) => a.guardar({ item: "MT-0250", quantidade: 20, indicado: ind, lido: ind }));
  assert.equal(await saldoDe(db, "MT-0250"), 20);
  assert.equal(luz.at(-1)?.cor, "verde");
  const mov = db.tabela("movimento").at(-1)!;
  assert.equal(mov.tipo, "entrada"); assert.equal(mov.usuario, "123"); assert.equal(mov.quantidade, 20);
});

test("RN06: endereço errado é barrado, vira 'erro evitado' no banco e não mexe no saldo", async () => {
  const db = await banco();
  const { resultado: ind } = await operar(db, "123", (a) => a.sugerirGuarda("MT-0250", 10));
  const errado = ind === "C1-A-03-3" ? "C1-A-03-2" : "C1-A-03-3";
  await assert.rejects(operar(db, "123", (a) => a.guardar({ item: "MT-0250", quantidade: 10, indicado: ind, lido: errado }), { lido: errado }), regra("RN06"));
  assert.equal(db.tabela("leitura_errada").length, 1);
  assert.equal(db.tabela("leitura_errada")[0].endereco_lido, errado);
  assert.equal(await saldoDe(db, "MT-0250"), 0);
  assert.equal((await carregar(db)).almox.leiturasErradas, 1);
});

test("RN02, RN07 e RN08 continuam barrando sem gravar nada", async () => {
  const db = await banco();
  const antes = JSON.stringify(db.tabelas.saldo);
  await assert.rejects(operar(db, "1", (a) => a.guardar({ item: "MT-0263", quantidade: 5, indicado: "C2-A-01-1", lido: "C2-A-01-1" })), regra("RN02"));
  await assert.rejects(operar(db, "1", (a) => a.guardar({ item: "MT-0250", quantidade: 5, indicado: "C1-A-01-2", lido: "C1-A-01-2" })), regra("RN07"));
  await assert.rejects(operar(db, "1", (a) => a.guardar({ item: "MT-0134", quantidade: 5, indicado: "FAB-A-01-1", lido: "FAB-A-01-1" })), regra("RN08"));
  assert.equal(JSON.stringify(db.tabelas.saldo), antes);
  assert.equal(db.tabela("movimento").length, 0);
});

test("RN07 FIFO entre requisições HTTP separadas: cada passo recarrega o banco e continua do ponto certo", async () => {
  const db = await banco();
  const p1 = (await operar(db, "1", (a) => a.proximoPasso(1)!)).resultado;
  assert.equal(p1.endereco, "C1-A-02-2"); assert.equal(p1.quantidade, 258);
  await operar(db, "1", (a) => a.iniciarPasso(1, a.proximoPasso(1)!));
  assert.equal(db.tabela("requisicao").find((r) => r.id === 1)!.status, "em_separacao");
  await operar(db, "1", (a) => a.confirmarPasso(1, a.proximoPasso(1)!, "C1-A-02-2", "MT-0115"));
  assert.equal(db.tabela("saldo").find((s) => s.quantidade === 258), undefined);   // endereço zerado some do banco
  const p2 = (await operar(db, "1", (a) => a.proximoPasso(1)!)).resultado;
  assert.equal(p2.endereco, "C1-A-02-3"); assert.equal(p2.quantidade, 12);          // faltavam 12, vêm do mais novo
  const saidas = db.tabela("movimento").filter((m) => m.tipo === "saida");
  assert.equal(saidas.length, 1); assert.equal(saidas[0].requisicao_id, 1);          // RN09
});

test("RN06 na separação: item errado é barrado e contado", async () => {
  const db = await banco();
  await assert.rejects(operar(db, "1", (a) => { const p = a.proximoPasso(1)!; return a.confirmarPasso(1, p, p.endereco, "MT-0263"); }, { lido: "MT-0263" }), regra("RN06"));
  assert.equal(db.tabela("leitura_errada").length, 1);
  assert.equal(await saldoDe(db, "MT-0115"), 298);
});

test("RN09: 'não localizado' persiste (passo pulado, contagem aberta, indicador) e a requisição fecha como não concluída", async () => {
  const db = await banco();
  const r = (await carregar(db)).almox.requisicoes.find((x) => x.id === 1)!;
  // separa tudo o que existe de MT-0134 (8 un): a requisição pede 2, depois pedimos mais 20 em outra requisição
  const id = await criarRequisicao(db, "Obra X", [{ item: "MT-0134", quantidade: 20 }]);
  await operar(db, "1", (a) => { const p = a.proximoPasso(id)!; a.iniciarPasso(id, p); a.confirmarPasso(id, p, p.endereco, "MT-0134"); });
  const sem = (await operar(db, "1", (a) => a.proximoPasso(id)!)).resultado;
  assert.equal(sem.endereco, "");
  await operar(db, "1", (a) => a.naoLocalizado(id, a.req(id).itens[0], "FAB-A-01-1"), { requisicaoId: id, item: "MT-0134", endereco: "FAB-A-01-1" });
  assert.equal(db.tabela("nao_localizado").length, 1);
  assert.equal(db.tabela("contagem").length, 1);
  assert.equal(db.tabela("contagem")[0].saldo_contado, null);
  const est = await carregar(db);
  assert.equal(est.almox.naoLocalizados, 1);
  assert.equal(est.almox.req(id).status, "nao_concluida");
  assert.equal(est.almox.proximoPasso(id), null);                                    // o passo pulado não volta
  assert.ok(r);
});

test("RN10: devolução com origem respeita o separado; sem origem vira pendente e não volta ao saldo", async () => {
  const db = await banco();
  await operar(db, "1", (a) => { const p = a.proximoPasso(1)!; a.iniciarPasso(1, p); a.confirmarPasso(1, p, p.endereco, "MT-0115"); });
  assert.equal((await carregar(db)).almox.devolucaoPossivel(1, "MT-0115"), 258);
  assert.equal((await carregar(db)).almox.devolucaoPossivel(1, "MT-0263"), 0);
  await operar(db, "1", (a) => a.registrarPendente("MT-0263", 5));
  assert.equal(db.tabela("devolucao_pendente").length, 1);
  assert.equal(await saldoDe(db, "MT-0263"), 400);
  const antes = await saldoDe(db, "MT-0115");
  const plano = (await operar(db, "1", (a) => a.planoGuarda("MT-0115", 100))).resultado;
  await operar(db, "1", (a) => a.guardar({ item: "MT-0115", quantidade: 100, indicado: plano[0].endereco, lido: plano[0].endereco, tipo: "devolucao", requisicaoId: 1 }));
  assert.equal(await saldoDe(db, "MT-0115"), antes + 100);
  assert.equal(db.tabela("movimento").at(-1)!.tipo, "devolucao");
  assert.equal((await carregar(db)).almox.devolucaoPossivel(1, "MT-0115"), 158);
  assert.equal((await carregar(db)).almox.indicadores().devolucoesRegistradasPct, 50);
});

test("RN12: tarefa expirada apaga o LED e deixa a requisição não concluída", async () => {
  const db = await banco();
  const { luz } = await operar(db, "1", (a) => { const p = a.proximoPasso(2)!; a.iniciarPasso(2, p); a.expirar(2, p.endereco); });
  assert.equal(luz.at(-1)?.cor, "apagado");
  assert.equal(db.tabela("requisicao").find((r) => r.id === 2)!.status, "nao_concluida");
});

test("cadastro: item novo é gravado com a curva recalculada; código repetido é barrado", async () => {
  const db = await banco();
  await operar(db, "1", (a) => a.cadastrarItem({ codigo: "mt-0301", descricao: "Teste", local: "C1", erp: 0, fisico: 0, consumo: 10, valor: 5, req: 200, tipo: "prateleira", unidade: "un" }));
  const novo = db.tabela("item").find((i) => i.codigo === "MT-0301")!;
  assert.equal(novo.classe_giro, "A");
  assert.equal(db.tabela("item").filter((i) => i.classe_giro).length, 21);            // 20 do Anexo A + o novo, todos classificados
  await assert.rejects(operar(db, "1", (a) => a.cadastrarItem({ codigo: "MT-0301", descricao: "x", local: "C1", erp: 0, fisico: 0, consumo: 1, valor: 1, req: 1, tipo: "piso" })), regra("CAD"));
});

test("requisição: valida item inexistente, quantidade e duplicidade", async () => {
  const db = await banco();
  await assert.rejects(criarRequisicao(db, "Obra", [{ item: "MT-9999", quantidade: 1 }]), regra("RN09"));
  await assert.rejects(criarRequisicao(db, "Obra", [{ item: "MT-0101", quantidade: 0 }]), regra("REQ"));
  await assert.rejects(criarRequisicao(db, "Obra", [{ item: "MT-0101", quantidade: 1 }, { item: "MT-0101", quantidade: 2 }]), regra("REQ"));
  await assert.rejects(criarRequisicao(db, " ", [{ item: "MT-0101", quantidade: 1 }]), regra("REQ"));
});

test("dashboard sobre o banco: acuracidade da amostra 25% e oficial 68%", async () => {
  const est = await carregar(await banco());
  assert.equal(est.acuracidadeAmostra, 25);
  assert.equal(est.almox.indicadores().acuracidadeEmpresa, 68);
});
