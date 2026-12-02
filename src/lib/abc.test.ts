import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { abcPorGiro, abcPorValor } from "./abc.ts";
import { parseEndereco, sugerirEndereco, type Endereco } from "./endereco.ts";

const itens = JSON.parse(readFileSync(new URL("../../data/anexoA.json", import.meta.url), "utf8"));
const base = itens.map((i: any) => ({ codigo: i.codigo, consumo: i.consumo, valor: i.valor, req: i.req }));
const classe = (l: any[], c: string) => l.find((x) => x.codigo === c)!.classe;

test("ABC por giro: 6 itens A (até 51,6%) e B até 81,9% (guia do PI)", () => {
  const g = abcPorGiro(base);
  assert.equal(g.filter((x) => x.classe === "A").length, 6);
  assert.equal(classe(g, "MT-0263"), "A"); // parafuso: o mais requisitado
  assert.equal(classe(g, "MT-0155"), "B"); // cruza 80% e fica em B
  assert.equal(classe(g, "MT-0190"), "C");
});
test("ABC por valor inverte o resultado: geomembrana A, parafuso C", () => {
  const v = abcPorValor(base);
  assert.equal(classe(v, "MT-0190"), "A");
  assert.equal(classe(v, "MT-0263"), "C");
});
test("RN01: padrão de endereço", () => {
  assert.deepEqual(parseEndereco("C2-A-03-2"), { local: "C2", rua: "A", prateleira: 3, nivel: 2 });
  assert.equal(parseEndereco("C5-A-03-2"), null);
  assert.equal(parseEndereco("C2-A-3-2"), null);
});
const E = (codigo: string, tipo: any, d: number, nivel: number, cap = 100): Endereco =>
  ({ codigo, tipo, capacidade: cap, distanciaSaidaM: d, nivel, livre: true });
test("RN02/RN03/RN08: sugestão respeita tipo, capacidade e classe", () => {
  const ends = [E("C1-A-01-2", "prateleira", 5, 2), E("C1-A-05-1", "prateleira", 40, 1), E("C2-A-01-2", "rack_barras", 3, 2)];
  assert.equal(sugerirEndereco({ tipo: "prateleira", classeGiro: "A", quantidade: 10 }, ends)?.codigo, "C1-A-01-2");
  assert.equal(sugerirEndereco({ tipo: "prateleira", classeGiro: "C", quantidade: 10 }, ends)?.codigo, "C1-A-05-1");
  assert.equal(sugerirEndereco({ tipo: "piso", classeGiro: "A", quantidade: 1 }, ends), null);
  assert.equal(sugerirEndereco({ tipo: "prateleira", classeGiro: "A", quantidade: 500 }, ends), null);
});
