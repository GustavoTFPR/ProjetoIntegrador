// Banco em memória que imita o que a API usa do Supabase (igualdade, upsert por coluna, ids seriais)
// e as restrições do schema que a regra precisa respeitar (RN09, RN10, RN11, unicidade de saldo por endereço).
import type { Db, Filtro, Row } from "../src/lib/db.ts";

export class MemDb implements Db {
  tabelas: Record<string, Row[]> = {};
  private serial: Record<string, number> = {};

  tabela(nome: string) { return (this.tabelas[nome] ??= []); }

  private confere(tabela: string, l: Row) {
    if (tabela === "movimento") {
      if (l.tipo === "saida" && !l.requisicao_id) throw new Error("rn09_saida_com_requisicao");
      if (l.tipo === "devolucao" && !l.requisicao_id) throw new Error("rn10_devolucao_com_origem");
      if (l.tipo === "ajuste" && !l.motivo) throw new Error("rn11_ajuste_com_motivo");
      if (!l.usuario) throw new Error("movimento.usuario é obrigatório");
    }
    if (tabela === "saldo" && !(Number(l.quantidade) >= 0)) throw new Error("saldo.quantidade >= 0");
    if (tabela === "saldo" && this.tabela("saldo").some((s) => s.endereco_id === l.endereco_id)) throw new Error("unique saldo.endereco_id");
  }

  async select(tabela: string, filtro: Filtro = {}) {
    return this.tabela(tabela).filter((r) => Object.entries(filtro).every(([k, v]) => (v === null ? r[k] == null : r[k] === v))).map((r) => ({ ...r }));
  }
  async insert(tabela: string, linhas: Row[]) {
    const saida: Row[] = [];
    for (const l of linhas) {
      const linha = { ...l };
      this.confere(tabela, linha);
      if (linha.id === undefined) linha.id = this.serial[tabela] = (this.serial[tabela] ?? this.tabela(tabela).length) + 1;
      this.tabela(tabela).push(linha); saida.push({ ...linha });
    }
    return saida;
  }
  async update(tabela: string, filtro: Filtro, valores: Row) {
    for (const r of this.tabela(tabela)) if (Object.entries(filtro).every(([k, v]) => r[k] === v)) Object.assign(r, valores);
  }
  async upsert(tabela: string, linhas: Row[], conflito: string) {
    for (const l of linhas) {
      const existente = this.tabela(tabela).find((r) => r[conflito] === l[conflito]);
      if (existente) Object.assign(existente, l);
      else { const linha = { ...l }; if (linha.id === undefined) linha.id = this.serial[tabela] = (this.serial[tabela] ?? this.tabela(tabela).length) + 1; this.tabela(tabela).push(linha); }
    }
  }
  async delete(tabela: string, filtro: Filtro) {
    this.tabelas[tabela] = this.tabela(tabela).filter((r) => !Object.entries(filtro).every(([k, v]) => r[k] === v));
  }
}
