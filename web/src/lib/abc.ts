// Curva ABC (RN03, RN04, RN05). Duas classificações a partir da mesma lista:
//  - por GIRO  (requisições/ano) -> define ONDE guardar
//  - por VALOR (consumo × preço) -> define QUANDO contar
export type Classe = "A" | "B" | "C";
export interface ItemABC { codigo: string; consumo: number; valor: number; req: number }
export interface Linha { codigo: string; medida: number; acumulado: number; classe: Classe }
export interface Cortes { a: number; b: number } // fração acumulada; padrão 0.5 e 0.8 (RN05)

export const CORTES_PADRAO: Cortes = { a: 0.5, b: 0.8 };

function classificar<T extends { codigo: string }>(
  itens: T[], medida: (i: T) => number, cortes: Cortes,
): Linha[] {
  const ord = [...itens].sort((x, y) => medida(y) - medida(x) || x.codigo.localeCompare(y.codigo));
  const total = ord.reduce((s, i) => s + medida(i), 0);
  let acc = 0;
  return ord.map((i) => {
    // o item que CRUZA o corte fica na classe de cima (regra do guia do PI)
    const antes = total === 0 ? 0 : acc / total;
    acc += medida(i);
    const classe: Classe = antes < cortes.a ? "A" : antes < cortes.b ? "B" : "C";
    return { codigo: i.codigo, medida: medida(i), acumulado: total === 0 ? 1 : acc / total, classe };
  });
}

export const abcPorGiro = (itens: ItemABC[], c: Cortes = CORTES_PADRAO) =>
  classificar(itens, (i) => i.req, c);

export const abcPorValor = (itens: ItemABC[], c: Cortes = CORTES_PADRAO) =>
  classificar(itens, (i) => i.consumo * i.valor, c);
