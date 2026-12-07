// Formatos de resposta compartilhados entre rotas da API e telas.
import type { Almox } from "./almox.ts";

export function itensComSaldo(a: Almox) {
  return [...a.itens.values()].map((i) => ({
    codigo: i.codigo, descricao: i.descricao, unidade: i.unidade ?? "un", tipo: i.tipo, valor: i.valor, consumo: i.consumo, req: i.req,
    classeGiro: i.classeGiro, classeValor: i.classeValor, local: i.local, erp: i.erp, fisico: i.fisico,
    saldo: a.saldoTotal(i.codigo),
    enderecos: a.saldos.filter((s) => s.item === i.codigo && s.quantidade > 0).map((s) => ({ endereco: s.endereco, quantidade: s.quantidade })),
  })).sort((x, y) => x.codigo.localeCompare(y.codigo));
}
export type ItemVista = ReturnType<typeof itensComSaldo>[number];
