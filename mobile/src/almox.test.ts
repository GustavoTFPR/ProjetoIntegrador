import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { criarDemo } from "./demo.ts";
import { ErroRegra, type ComandoLuz } from "./almox.ts";

const itens = JSON.parse(readFileSync(new URL("../../data/anexoA.json", import.meta.url), "utf-8"));
const novo = () => { const luz: ComandoLuz[] = []; return { a: criarDemo(itens, (c) => luz.push(c)), luz }; };
const regra = (rn: string) => (e: unknown) => e instanceof ErroRegra && e.rn === rn;

test("RN06: endereço lido diferente do indicado bloqueia, acende vermelho e conta erro evitado", () => {
  const { a, luz } = novo();
  const ind = a.sugerirGuarda("MT-0250", 10);
  const errado = ind === "C1-A-03-3" ? "C1-A-03-2" : "C1-A-03-3";
  assert.throws(() => a.guardar({ item: "MT-0250", quantidade: 10, indicado: ind, lido: errado }), regra("RN06"));
  assert.equal(a.leiturasErradas, 1);
  assert.equal(luz.at(-1)?.cor, "vermelho");
  assert.equal(a.saldoTotal("MT-0250"), 0);
});

test("RN02: parafuso (prateleira) não vai para rack de barras", () => {
  const { a } = novo();
  assert.throws(() => a.guardar({ item: "MT-0263", quantidade: 5, indicado: "C2-A-01-1", lido: "C2-A-01-1" }), regra("RN02"));
});

test("RN07: um endereço guarda um único item", () => {
  const { a } = novo();
  assert.throws(() => a.guardar({ item: "MT-0250", quantidade: 5, indicado: "C1-A-01-2", lido: "C1-A-01-2" }), regra("RN07"));
});

test("RN08: não guarda acima da capacidade", () => {
  const { a } = novo();
  assert.throws(() => a.guardar({ item: "MT-0134", quantidade: 5, indicado: "FAB-A-01-1", lido: "FAB-A-01-1" }), regra("RN08"));
});

test("guarda feliz: sugere, confirma, saldo sobe e LED fica verde", () => {
  const { a, luz } = novo();
  const ind = a.sugerirGuarda("MT-0250", 20);
  a.guardar({ item: "MT-0250", quantidade: 20, indicado: ind, lido: ind });
  assert.equal(a.saldoTotal("MT-0250"), 20);
  assert.equal(luz.at(-1)?.cor, "verde");
});

test("RN07 FIFO: separação sai primeiro do endereço com entrada mais antiga", () => {
  const { a } = novo();
  const p = a.proximoPasso(1)!;
  assert.equal(p.endereco, "C1-A-02-2");
  assert.equal(p.quantidade, 258);
  a.iniciarPasso(1, p);
  a.confirmarPasso(1, p, "C1-A-02-2", "MT-0115");
  const p2 = a.proximoPasso(1)!;
  assert.equal(p2.endereco, "C1-A-02-3");   // faltavam 12, vêm do mais novo
  assert.equal(p2.quantidade, 12);
});

test("RN06 na separação: item errado é barrado", () => {
  const { a } = novo();
  const p = a.proximoPasso(1)!;
  assert.throws(() => a.confirmarPasso(1, p, p.endereco, "MT-0263"), regra("RN06"));
  assert.equal(a.saldoTotal("MT-0115"), 298);
});

test("RN09: saldo insuficiente vira 'não localizado' e abre contagem do endereço", () => {
  const { a } = novo();
  const r = a.novaRequisicao("Obra X", [{ item: "MT-0134", quantidade: 20 }]);
  const p = a.proximoPasso(r.id)!;
  a.iniciarPasso(r.id, p); a.confirmarPasso(r.id, p, p.endereco, "MT-0134");   // leva os 8 que existem
  assert.equal(a.proximoPasso(r.id)!.endereco, "");                              // sem saldo
  a.naoLocalizado(r.id, r.itens[0], p.endereco);
  assert.equal(a.naoLocalizados, 1);
  assert.deepEqual(a.contagensAbertas, ["FAB-A-01-1"]);
  assert.equal(r.status, "nao_concluida");
});

test("RN09: não existe baixa avulsa (requisição inexistente)", () => {
  const { a } = novo();
  assert.throws(() => a.proximoPasso(99), regra("RN09"));
});

test("RN10: devolução sem origem fica pendente e não volta ao saldo; com origem respeita o separado", () => {
  const { a } = novo();
  a.registrarPendente("MT-0263", 5);
  assert.equal(a.saldoTotal("MT-0263"), 400);
  assert.equal(a.indicadores().devolucoesRegistradasPct, 0);
  const p = a.proximoPasso(1)!; a.iniciarPasso(1, p); a.confirmarPasso(1, p, p.endereco, "MT-0115");
  assert.equal(a.devolucaoPossivel(1, "MT-0115"), 258);
  assert.equal(a.devolucaoPossivel(1, "MT-0263"), 0);
});

test("RN12: tarefa sem confirmação expira, LED apaga e requisição fica não concluída", () => {
  const { a, luz } = novo();
  const p = a.proximoPasso(2)!; a.iniciarPasso(2, p);
  a.expirar(2, p.endereco);
  assert.equal(luz.at(-1)?.cor, "apagado");
  assert.equal(a.req(2).status, "nao_concluida");
});

test("dashboard: acuracidade da amostra é 25% (5 de 20) e a oficial é 68%", () => {
  const i = novo().a.indicadores();
  assert.equal(i.acuracidadeAmostra, 25);
  assert.equal(i.acuracidadeEmpresa, 68);
});

test("curva ABC: parafuso é A por giro e C por valor", () => {
  const it = novo().a.item("MT-0263");
  assert.equal(it.classeGiro, "A");
  assert.equal(it.classeValor, "C");
});

test("RN08: quantidade que não cabe em um endereço é dividida em dois (endereço atual + próximo)", () => {
  const { a } = novo();
  const plano = a.planoGuarda("MT-0250", 700);          // livres de prateleira: 2 endereços de 500
  assert.equal(plano.length, 2);
  assert.deepEqual(plano.map((p) => p.destinada), [500, 200]);
  assert.notEqual(plano[0].endereco, plano[1].endereco);
  assert.throws(() => a.planoGuarda("MT-0250", 1200), regra("RN08"));   // acima da soma dos livres
});

test("cadastro: novo item recalcula a curva ABC e barra código repetido", () => {
  const { a } = novo();
  a.cadastrarItem({ codigo: "mt-0301", descricao: "Teste", local: "C1", erp: 0, fisico: 0, consumo: 10, valor: 5, req: 200, tipo: "prateleira" });
  assert.equal(a.item("MT-0301").classeGiro, "A");
  assert.throws(() => a.cadastrarItem({ codigo: "MT-0301", descricao: "x", local: "C1", erp: 0, fisico: 0, consumo: 1, valor: 1, req: 1, tipo: "piso" }));
});

test("simulação do cadastro (tela Cadastro): cadastra, classifica, sugere endereço da maquete, acende LED e barra código repetido", () => {
  const { a, luz } = novo();
  const it = a.cadastrarItem({ codigo: "MT-0301", descricao: "Luva de correr PVC 100mm", local: "C1", erp: 0, fisico: 0, tipo: "prateleira", unidade: "peça", valor: 24.9, consumo: 1100, req: 76 });
  assert.equal(it.classeGiro, "A");                     // 76 requisições/ano: 3º mais requisitado
  const end = a.planoGuarda(it.codigo, 1)[0].endereco;
  assert.equal(a.endereco(end).tipo, "prateleira");     // RN02
  a.acenderLuz(end);
  assert.deepEqual(luz.at(-1), { endereco: end, canal: a.endereco(end).canal, cor: "azul", modo: "piscar", timeout_s: 60 });
  assert.ok(luz.at(-1)!.canal >= 0);                    // posição da estante com LED
  assert.throws(() => a.cadastrarItem({ ...it }), regra("CAD"));
});
