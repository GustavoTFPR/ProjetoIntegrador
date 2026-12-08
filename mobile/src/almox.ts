// Regras de negócio do almoxarifado Kemia (RN01 a RN13), sem dependência de React Native:
// roda no app e nos testes (node). A mesma lógica deve existir na API (a regra fica na API, não só no app).
import { abcPorGiro, abcPorValor, type Classe } from "../../src/lib/abc.ts";
import { sugerirEndereco, enderecoValido, type TipoArmazenagem, type Endereco } from "../../src/lib/endereco.ts";

export interface ItemDef {
  codigo: string; descricao: string; local: string; erp: number; fisico: number;
  consumo: number; valor: number; req: number; tipo: TipoArmazenagem;
  unidade?: string; pesoKg?: number;   // pesoKg = peso por unidade (opcional)
}
export interface EnderecoDef { codigo: string; tipo: TipoArmazenagem; capacidade: number; distanciaSaidaM: number; nivel: number; canal: number }
export interface Item extends ItemDef { classeGiro: Classe; classeValor: Classe }
export interface Saldo { item: string; endereco: string; quantidade: number; entradaEm: number }
export interface Movimento { tipo: "entrada" | "saida" | "devolucao" | "ajuste"; item: string; endereco: string; quantidade: number; requisicaoId?: number; em: number }
export interface ReqItem { item: string; quantidade: number; separada: number; pulado: boolean }
export interface Requisicao {
  id: number; obra: string; status: "aberta" | "em_separacao" | "concluida" | "nao_concluida";
  itens: ReqItem[]; iniciadaEm?: number; concluidaEm?: number;
}
export interface ComandoLuz { endereco: string; canal: number; cor: "azul" | "verde" | "vermelho" | "apagado"; modo: "fixo" | "piscar"; timeout_s: number }
export interface Passo { reqItem: ReqItem; endereco: string; quantidade: number }

// Erro de regra de negócio: a tela mostra a mensagem e a regra violada.
export class ErroRegra extends Error {
  rn: string;
  constructor(rn: string, mensagem: string) { super(mensagem); this.rn = rn; this.name = "ErroRegra"; }
}

export class Almox {
  itens = new Map<string, Item>();
  enderecos = new Map<string, EnderecoDef>();
  saldos: Saldo[] = [];
  movimentos: Movimento[] = [];
  requisicoes: Requisicao[] = [];
  pendentes: { item: string; quantidade: number; em: number }[] = [];
  contagensAbertas: string[] = [];
  leiturasErradas = 0;
  naoLocalizados = 0;
  versao = 0;
  private ouvintes = new Set<() => void>();
  private onLuz: (c: ComandoLuz) => void;
  private agora: () => number;

  constructor(itens: ItemDef[], enderecos: EnderecoDef[], onLuz: (c: ComandoLuz) => void = () => {}, agora: () => number = Date.now) {
    this.onLuz = onLuz; this.agora = agora;
    for (const i of itens) this.itens.set(i.codigo, { ...i, classeGiro: "C", classeValor: "C" });
    this.recalcular();
    for (const e of enderecos) this.enderecos.set(e.codigo, e);
  }

  // Recalcula as duas curvas ABC (RN03/RN04) com os cortes padrão (RN05).
  private recalcular() {
    const lista = [...this.itens.values()];
    const base = lista.map((i) => ({ codigo: i.codigo, consumo: i.consumo, valor: i.valor, req: i.req }));
    const g = new Map(abcPorGiro(base).map((l) => [l.codigo, l.classe]));
    const v = new Map(abcPorValor(base).map((l) => [l.codigo, l.classe]));
    for (const i of lista) { i.classeGiro = g.get(i.codigo)!; i.classeValor = v.get(i.codigo)!; }
  }
  cadastrarItem(d: ItemDef): Item {
    const codigo = d.codigo.trim().toUpperCase();
    if (!/^MT-\d{4,5}$/.test(codigo)) throw new ErroRegra("CAD", "Código MT inválido (ex.: MT-0301).");
    if (this.itens.has(codigo)) throw new ErroRegra("CAD", `${codigo} já está cadastrado.`);
    if (!d.descricao.trim()) throw new ErroRegra("CAD", "Informe a descrição.");
    this.itens.set(codigo, { ...d, codigo, classeGiro: "C", classeValor: "C" });
    this.recalcular(); this.mudou();
    return this.itens.get(codigo)!;
  }

  subscribe = (f: () => void) => { this.ouvintes.add(f); return () => { this.ouvintes.delete(f); }; };
  getVersao = () => this.versao;
  private mudou() { this.versao++; this.ouvintes.forEach((f) => f()); }

  // Semeia saldo inicial já endereçado (dados de demonstração).
  semear(saldos: Saldo[]) { this.saldos.push(...saldos); this.mudou(); }
  novaRequisicao(obra: string, itens: { item: string; quantidade: number }[]) {
    const r: Requisicao = { id: this.requisicoes.length + 1, obra, status: "aberta", itens: itens.map((i) => ({ ...i, separada: 0, pulado: false })) };
    this.requisicoes.push(r); this.mudou(); return r;
  }

  item(codigo: string): Item {
    const i = this.itens.get(codigo.trim().toUpperCase());
    if (!i) throw new ErroRegra("RN09", `Item ${codigo} não cadastrado.`);
    return i;
  }
  endereco(codigo: string): EnderecoDef {
    const c = codigo.trim().toUpperCase();
    if (!enderecoValido(c)) throw new ErroRegra("RN01", `Código ${codigo} fora do padrão LOCAL-RUA-PRATELEIRA-NÍVEL.`);
    const e = this.enderecos.get(c);
    if (!e) throw new ErroRegra("RN01", `Endereço ${c} não existe no cadastro.`);
    return e;
  }
  saldoEm(endereco: string) { return this.saldos.find((s) => s.endereco === endereco && s.quantidade > 0); }
  saldoTotal(item: string) { return this.saldos.filter((s) => s.item === item).reduce((t, s) => t + s.quantidade, 0); }

  private luzPara(endereco: string, cor: ComandoLuz["cor"], modo: ComandoLuz["modo"], timeout_s = 0) {
    const e = this.enderecos.get(endereco); if (!e) return;
    this.onLuz({ endereco, canal: e.canal, cor, modo, timeout_s });
  }

  // UC08 (localizar): acende o LED do endereço para o almoxarife achar o item.
  acenderLuz(endereco: string) { const e = this.endereco(endereco); this.luzPara(e.codigo, "azul", "piscar", 60); }

  // ---- GUARDA (put-away): RN02, RN03, RN07, RN08 ----
  // Plano de guarda: um endereço, ou vários quando a quantidade não cabe em um só (RN08).
  planoGuarda(codigoItem: string, quantidade: number): { endereco: string; disponivel: number; destinada: number }[] {
    const it = this.item(codigoItem);
    if (quantidade <= 0) return [];
    let lista: Endereco[] = [...this.enderecos.values()].map((e) => ({
      codigo: e.codigo, tipo: e.tipo, capacidade: e.capacidade, distanciaSaidaM: e.distanciaSaidaM, nivel: e.nivel,
      livre: !this.saldoEm(e.codigo),                     // RN07: um único item por endereço
    }));
    const inteiro = sugerirEndereco({ tipo: it.tipo, classeGiro: it.classeGiro, quantidade }, lista);
    if (inteiro) return [{ endereco: inteiro.codigo, disponivel: inteiro.capacidade, destinada: quantidade }];
    const plano: { endereco: string; disponivel: number; destinada: number }[] = [];
    let resto = quantidade;
    while (resto > 0) {
      const e = sugerirEndereco({ tipo: it.tipo, classeGiro: it.classeGiro, quantidade: 1 }, lista);
      if (!e) throw new ErroRegra("RN08", `Faltam ${resto} un sem endereço livre e compatível. Chame o gestor.`);
      const destinada = Math.min(resto, e.capacidade);
      plano.push({ endereco: e.codigo, disponivel: e.capacidade, destinada });
      resto -= destinada;
      lista = lista.map((x) => (x.codigo === e.codigo ? { ...x, livre: false } : x));
    }
    return plano;
  }
  indicarLuz(endereco: string) { this.luzPara(endereco, "azul", "piscar", 300); }

  sugerirGuarda(codigoItem: string, quantidade: number): string {
    const e = this.planoGuarda(codigoItem, quantidade)[0].endereco;
    this.indicarLuz(e);
    return e;
  }
  guardar(p: { item: string; quantidade: number; indicado: string; lido: string; tipo?: "entrada" | "devolucao"; requisicaoId?: number }) {
    const it = this.item(p.item);
    const indicado = p.indicado.toUpperCase(), lido = p.lido.trim().toUpperCase();
    if (lido !== indicado) {                              // RN06 (dupla leitura)
      this.leiturasErradas++; this.luzPara(indicado, "vermelho", "piscar", 300); this.mudou();
      throw new ErroRegra("RN06", `Endereço lido (${lido}) é diferente do indicado (${indicado}). Erro evitado.`);
    }
    const e = this.endereco(lido);
    if (e.tipo !== it.tipo) throw new ErroRegra("RN02", `${it.codigo} é de armazenagem "${it.tipo}" e o endereço é "${e.tipo}".`);
    const ocupante = this.saldoEm(e.codigo);
    if (ocupante && ocupante.item !== it.codigo) throw new ErroRegra("RN07", `${e.codigo} já guarda outro item (${ocupante.item}).`);
    if ((ocupante?.quantidade ?? 0) + p.quantidade > e.capacidade) throw new ErroRegra("RN08", `Acima da capacidade de ${e.codigo} (${e.capacidade}).`);
    if (ocupante) ocupante.quantidade += p.quantidade;
    else this.saldos.push({ item: it.codigo, endereco: e.codigo, quantidade: p.quantidade, entradaEm: this.agora() });
    this.movimentos.push({ tipo: p.tipo ?? "entrada", item: it.codigo, endereco: e.codigo, quantidade: p.quantidade, requisicaoId: p.requisicaoId, em: this.agora() });
    this.luzPara(e.codigo, "verde", "fixo");              // RN12: verde fixo 3 s
    this.mudou();
  }

  // ---- SEPARAÇÃO (picking): RN06, RN07 (FIFO), RN09, RN12 ----
  proximoPasso(reqId: number): Passo | null {
    const r = this.req(reqId);
    for (const ri of r.itens) {
      if (ri.pulado || ri.separada >= ri.quantidade) continue;
      const fila = this.saldos.filter((s) => s.item === ri.item && s.quantidade > 0).sort((a, b) => a.entradaEm - b.entradaEm);  // FIFO
      if (fila.length === 0) return { reqItem: ri, endereco: "", quantidade: 0 };   // sem saldo: tela oferece "não localizado"
      const quantidade = Math.min(ri.quantidade - ri.separada, fila[0].quantidade);
      return { reqItem: ri, endereco: fila[0].endereco, quantidade };
    }
    return null;
  }

  iniciarPasso(reqId: number, p: Passo) {
    const r = this.req(reqId);
    if (!r.iniciadaEm) { r.iniciadaEm = this.agora(); r.status = "em_separacao"; }
    this.luzPara(p.endereco, "azul", "piscar", 300);
    this.mudou();
  }

  confirmarPasso(reqId: number, p: Passo, enderecoLido: string, itemLido: string, quantidade = p.quantidade) {
    const lido = enderecoLido.trim().toUpperCase();
    if (lido !== p.endereco) {
      this.leiturasErradas++; this.luzPara(p.endereco, "vermelho", "piscar", 300); this.mudou();
      throw new ErroRegra("RN06", `Endereço lido (${lido}) é diferente do indicado (${p.endereco}). Erro evitado.`);
    }
    if (itemLido.trim().toUpperCase() !== p.reqItem.item) {
      this.leiturasErradas++; this.luzPara(p.endereco, "vermelho", "piscar", 300); this.mudou();
      throw new ErroRegra("RN06", `Item lido (${itemLido.trim().toUpperCase()}) não é o pedido (${p.reqItem.item}).`);
    }
    const s = this.saldoEm(p.endereco)!;
    s.quantidade -= quantidade;
    p.reqItem.separada += quantidade;
    this.movimentos.push({ tipo: "saida", item: p.reqItem.item, endereco: p.endereco, quantidade, requisicaoId: reqId, em: this.agora() });  // RN09: toda saída tem requisição
    this.luzPara(p.endereco, "verde", "fixo");
    this.fecharSePronta(reqId); this.mudou();
  }

  // RN09: saldo não bastou -> "item não localizado" e abre a contagem do endereço.
  naoLocalizado(reqId: number, ri: ReqItem, endereco?: string) {
    this.naoLocalizados++; ri.pulado = true;
    if (endereco) this.contagensAbertas.push(endereco);
    this.fecharSePronta(reqId); this.mudou();
  }

  // RN12: 5 min sem confirmação -> LED apaga e a tarefa fica "não concluída".
  expirar(reqId: number, endereco: string) {
    this.luzPara(endereco, "apagado", "fixo"); this.req(reqId).status = "nao_concluida"; this.mudou();
  }

  private fecharSePronta(reqId: number) {
    const r = this.req(reqId);
    if (r.itens.some((i) => !i.pulado && i.separada < i.quantidade)) return;
    r.concluidaEm = this.agora();
    r.status = r.itens.some((i) => i.pulado) ? "nao_concluida" : "concluida";
  }
  req(id: number) {
    const r = this.requisicoes.find((x) => x.id === id);
    if (!r) throw new ErroRegra("RN09", `Requisição ${id} não existe: não há baixa avulsa.`);
    return r;
  }

  // ---- DEVOLUÇÃO: RN10 ----
  devolucaoPossivel(reqId: number, codigoItem: string) {
    const ri = this.req(reqId).itens.find((i) => i.item === codigoItem);
    if (!ri) return 0;
    const jaDevolvido = this.movimentos.filter((m) => m.tipo === "devolucao" && m.requisicaoId === reqId && m.item === codigoItem).reduce((t, m) => t + m.quantidade, 0);
    return ri.separada - jaDevolvido;
  }
  registrarPendente(item: string, quantidade: number) {   // sem requisição de origem: não volta ao saldo
    this.item(item); this.pendentes.push({ item, quantidade, em: this.agora() }); this.mudou();
  }

  // ---- DASHBOARD ----
  indicadores() {
    const conc = this.requisicoes.filter((r) => r.concluidaEm && r.iniciadaEm && r.status === "concluida");
    const tempoMedioMin = conc.length ? conc.reduce((t, r) => t + (r.concluidaEm! - r.iniciadaEm!), 0) / conc.length / 60000 : null;
    const todos = [...this.itens.values()];
    const acuracidadeAmostra = Math.round((1000 * todos.filter((i) => i.erp === i.fisico).length) / todos.length) / 10;
    const dev = this.movimentos.filter((m) => m.tipo === "devolucao").length;
    const devTot = dev + this.pendentes.length;
    const locais = new Map<string, { total: number; ocupados: number }>();
    for (const e of this.enderecos.values()) {
      const l = e.codigo.split("-")[0];
      const x = locais.get(l) ?? { total: 0, ocupados: 0 };
      x.total++; if (this.saldoEm(e.codigo)) x.ocupados++;
      locais.set(l, x);
    }
    return {
      tempoMedioMin, acuracidadeAmostra, acuracidadeEmpresa: 68,
      naoLocalizados: this.naoLocalizados, errosBarrados: this.leiturasErradas,
      devolucoesRegistradasPct: devTot ? Math.round((1000 * dev) / devTot) / 10 : null,
      ocupacao: [...locais.entries()].map(([local, v]) => ({ local, ...v, pct: Math.round((100 * v.ocupados) / v.total) })),
      requisicoes: this.requisicoes.length, concluidas: conc.length,
    };
  }
}
