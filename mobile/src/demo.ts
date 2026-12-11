// Dados de demonstração: endereços da maquete (mesmos de supabase/seed.sql) + saldo inicial e duas requisições.
// Canais 0 a 7 = posições da estante com LED (firmware/kemia_led); FAB e PAT ficam fora da estante (canal -1, sem LED).
import { Almox, type ComandoLuz, type EnderecoDef, type ItemDef, type Saldo } from "./almox.ts";

export const ENDERECOS_MAQUETE: EnderecoDef[] = [
  { codigo: "C1-A-01-3", tipo: "prateleira", capacidade: 500, distanciaSaidaM: 4, nivel: 3, canal: 0 },
  { codigo: "C1-A-02-3", tipo: "prateleira", capacidade: 500, distanciaSaidaM: 8, nivel: 3, canal: 1 },
  { codigo: "C1-A-03-3", tipo: "prateleira", capacidade: 500, distanciaSaidaM: 12, nivel: 3, canal: 2 },
  { codigo: "C1-A-01-2", tipo: "prateleira", capacidade: 500, distanciaSaidaM: 4, nivel: 2, canal: 3 },
  { codigo: "C1-A-02-2", tipo: "prateleira", capacidade: 500, distanciaSaidaM: 8, nivel: 2, canal: 4 },
  { codigo: "C1-A-03-2", tipo: "prateleira", capacidade: 500, distanciaSaidaM: 12, nivel: 2, canal: 5 },
  { codigo: "C2-A-01-1", tipo: "rack_barras", capacidade: 200, distanciaSaidaM: 6, nivel: 1, canal: 6 },
  { codigo: "C2-A-02-1", tipo: "rack_barras", capacidade: 200, distanciaSaidaM: 12, nivel: 1, canal: 7 },
  { codigo: "FAB-A-01-1", tipo: "piso", capacidade: 10, distanciaSaidaM: 20, nivel: 1, canal: -1 },
  { codigo: "PAT-A-01-1", tipo: "externo_coberto", capacidade: 2000, distanciaSaidaM: 30, nivel: 1, canal: -1 },
];

const h = 3600_000;
export function criarDemo(itens: ItemDef[], onLuz: (c: ComandoLuz) => void = () => {}, agora: () => number = Date.now): Almox {
  const a = new Almox(itens, ENDERECOS_MAQUETE, onLuz, agora);
  const t = agora();
  const s = (item: string, endereco: string, quantidade: number, horasAtras: number): Saldo => ({ item, endereco, quantidade, entradaEm: t - horasAtras * h });
  a.semear([
    s("MT-0115", "C1-A-02-2", 258, 72),   // entrada mais antiga (FIFO sai daqui primeiro)
    s("MT-0115", "C1-A-02-3", 40, 10),    // mesmo item em 2 endereços (RN07 permite)
    s("MT-0263", "C1-A-01-2", 400, 50),
    s("MT-0271", "C1-A-01-3", 162, 40),
    s("MT-0101", "C2-A-01-1", 104, 30),
    s("MT-0161", "C2-A-02-1", 188, 20),
    s("MT-0134", "FAB-A-01-1", 8, 15),
    s("MT-0190", "PAT-A-01-1", 1045, 12),
  ]);
  a.novaRequisicao("ETE Nova Friburgo", [
    { item: "MT-0115", quantidade: 270 }, { item: "MT-0263", quantidade: 100 },
    { item: "MT-0101", quantidade: 10 }, { item: "MT-0134", quantidade: 2 },
  ]);
  a.novaRequisicao("ETE Petrópolis", [{ item: "MT-0271", quantidade: 30 }, { item: "MT-0161", quantidade: 20 }]);
  return a;
}

// Unidade de medida por item (do Anexo A) e peso por unidade só onde a unidade já é o próprio peso.
const UNIDADES: Record<string, string> = {
  "MT-0101": "barra", "MT-0102": "barra", "MT-0115": "peça", "MT-0120": "peça", "MT-0134": "un", "MT-0140": "un",
  "MT-0155": "chapa", "MT-0161": "barra", "MT-0177": "kg", "MT-0182": "rolo", "MT-0190": "m²", "MT-0203": "un",
  "MT-0215": "metro", "MT-0221": "un", "MT-0230": "un", "MT-0244": "un", "MT-0250": "un", "MT-0263": "un",
  "MT-0271": "metro", "MT-0288": "galão",
};
export const enriquecer = (itens: ItemDef[]): ItemDef[] =>
  itens.map((i) => ({ ...i, unidade: i.unidade ?? UNIDADES[i.codigo] ?? "un", pesoKg: i.pesoKg ?? (UNIDADES[i.codigo] === "kg" ? 1 : undefined) }));
