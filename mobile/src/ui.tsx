import React from "react";
import { Pressable, Text, View, StyleSheet, type ViewStyle } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ErroRegra } from "./almox.ts";

export const cor = {
  navy: "#0B2F4D", logo: "#4ADE80", teal: "#166534", fundo: "#F1F5F9", texto: "#0F172A", suave: "#475569", borda: "#E2E8F0",
  azul: "#0B4DA2", verde: "#166534", vermelho: "#991B1B", branco: "#FFFFFF", azulClaro: "#E0F2FE", verdeClaro: "#DCFCE7",
};
export type NomeIcone = React.ComponentProps<typeof MaterialCommunityIcons>["name"];
export const Icone = ({ nome, tam = 22, c = cor.navy }: { nome: NomeIcone; tam?: number; c?: string }) => <MaterialCommunityIcons name={nome} size={tam} color={c} />;

const PLURAL: Record<string, string> = { barra: "barras", peça: "peças", chapa: "chapas", rolo: "rolos", metro: "metros", galão: "galões", saco: "sacos" };
export const pl = (u: string | undefined, n: number) => { const x = u ?? "un"; return n === 1 ? x : PLURAL[x] ?? x; };
export const TIPOS: Record<string, string> = { prateleira: "Prateleira", rack_barras: "Rack de barras", piso: "Piso", externo_coberto: "Externo coberto" };

// Respeita notch e barra de status de cada aparelho (Android e iOS) com as áreas seguras.
export function Cabecalho({ titulo, onVoltar }: { sub?: string; titulo?: string; onVoltar?: () => void }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[s.cab, { paddingTop: top + 10 }]}>
      {onVoltar && <Pressable onPress={onVoltar} hitSlop={14} accessibilityRole="button" accessibilityLabel="Voltar"><Icone nome="chevron-left" tam={32} c="#fff" /></Pressable>}
      <View style={s.logo}><Icone nome="cube-outline" tam={36} c="#fff" /><Text style={s.logoTx}>Kemia Estoque</Text></View>
      <Text style={s.cabDir}>{titulo}</Text>
    </View>
  );
}
export function Rodape() {
  const { bottom } = useSafeAreaInsets();   // barra de gestos / 3 botões do Android
  return <View style={[s.rodape, { paddingBottom: 14 + bottom }]}><Text style={s.rodapeTx}>© SENAI Registrado 2026</Text></View>;
}

export const Card = ({ children, estilo }: { children: React.ReactNode; estilo?: ViewStyle }) => <View style={[s.card, estilo]}>{children}</View>;
export const Rotulo = ({ children }: { children: React.ReactNode }) => <Text style={s.rotulo}>{children}</Text>;
export function Secao({ icone, titulo, fundo, children }: { icone: NomeIcone; titulo: string; fundo?: string; children: React.ReactNode }) {
  return (
    <View style={[s.card, { backgroundColor: fundo ?? "#fff" }]}>
      <View style={s.secTit}><Icone nome={icone} tam={26} /><Text style={s.secTx}>{titulo}</Text></View>
      {children}
    </View>
  );
}
export function Selo({ classe }: { classe: string }) {
  const bg = classe === "A" ? "#16A34A" : classe === "B" ? "#CA8A04" : "#64748B";
  return <View style={[s.selo, { backgroundColor: bg }]}><Text style={s.seloTx}>{classe}</Text></View>;
}
export const Sucesso = ({ texto }: { texto: string }) => (
  <View style={s.sucesso}><Icone nome="check-circle" tam={30} c="#16A34A" /><Text style={s.sucessoTx}>{texto}</Text></View>
);

export function Botao({ texto, sub, icone, onPress, tipo = "primario", desabilitado }: { texto: string; sub?: string; icone?: NomeIcone; onPress: () => void; tipo?: "primario" | "perigo" | "neutro"; desabilitado?: boolean }) {
  const st = tipo === "primario" ? s.bP : tipo === "perigo" ? s.bD : s.bN;
  const c = tipo === "primario" ? cor.branco : tipo === "perigo" ? cor.vermelho : cor.navy;
  return (
    <Pressable onPress={onPress} disabled={desabilitado} accessibilityRole="button" style={[s.botao, st, desabilitado && { opacity: 0.45 }]}>
      <View style={s.linhaC}>{icone && <Icone nome={icone} tam={24} c={c} />}<Text style={[s.botaoTx, { color: c }]}>{texto}</Text></View>
      {sub && <Text style={{ color: c, fontSize: 13 }}>{sub}</Text>}
    </Pressable>
  );
}

// Mensagem de erro de regra (RN) em destaque vermelho.
export function Alerta({ erro }: { erro: unknown }) {
  if (!erro) return null;
  const rn = erro instanceof ErroRegra ? erro.rn : "";
  const msg = erro instanceof Error ? erro.message : String(erro);
  return <View style={s.alerta} accessibilityRole="alert"><Text style={s.alertaTx}>{rn ? `${rn} · ` : ""}{msg}</Text></View>;
}

export const LED: Record<string, { cor: string; nome: string }> = {
  azul: { cor: "#2563EB", nome: "Azul (piscando)" }, verde: { cor: "#16A34A", nome: "Verde (confirmado)" },
  vermelho: { cor: "#DC2626", nome: "Vermelho (piscando)" }, apagado: { cor: "#9CA3AF", nome: "Apagado" },
};
export function LedVirtual({ endereco, corLed }: { endereco: string; corLed: string }) {
  return <View style={s.linhaC}><View style={[s.ledBola, { backgroundColor: (LED[corLed] ?? LED.apagado).cor }]} /><Text style={s.rotulo}>LED {endereco}: {corLed}</Text></View>;
}

// Desenho da maquete física (estante de 3 prateleiras, mesmo layout do firmware): só endereços com LED (canal >= 0).
// A posição acesa aparece na cor do LED e pisca quando o modo é "piscar".
export function MaqueteVirtual({ enderecos, aceso }: {
  enderecos: { codigo: string; nivel: number; canal: number }[];
  aceso?: { endereco: string; cor: string; modo: string } | null;
}) {
  const [fase, setFase] = React.useState(true);
  const piscando = aceso?.modo === "piscar";
  React.useEffect(() => {
    if (!piscando) { setFase(true); return; }
    const t = setInterval(() => setFase((x) => !x), 400);
    return () => clearInterval(t);
  }, [piscando, aceso?.endereco]);
  const comLed = enderecos.filter((e) => e.canal >= 0);
  const niveis = [...new Set(comLed.map((e) => e.nivel))].sort((a, b) => b - a);   // de cima para baixo
  return (
    <View style={{ backgroundColor: "#8B5E34", borderRadius: 10, padding: 8, gap: 8 }}>
      {niveis.map((n) => (
        <View key={n} style={{ backgroundColor: "#C8A27A", borderRadius: 6, padding: 6, gap: 4 }}>
          <Text style={{ fontSize: 11, color: "#3F2A14", fontWeight: "700" }}>Nível {n}</Text>
          <View style={{ flexDirection: "row", gap: 6 }}>
            {comLed.filter((e) => e.nivel === n).sort((a, b) => a.codigo.localeCompare(b.codigo)).map((e) => {
              const ligado = aceso?.endereco === e.codigo && aceso.cor !== "apagado" && fase;
              return (
                <View key={e.codigo} style={{ flex: 1, alignItems: "center", gap: 3 }}>
                  <View style={{ alignSelf: "stretch", height: 10, borderRadius: 5, backgroundColor: ligado ? (LED[aceso!.cor] ?? LED.apagado).cor : "#1F2937" }} />
                  <Text style={{ fontSize: 10, color: "#3F2A14", fontWeight: aceso?.endereco === e.codigo ? "700" : "400" }}>{e.codigo}</Text>
                </View>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

// Etiqueta ilustrativa do código lido (não é um código de barras válido).
export function CodigoBarras({ codigo }: { codigo: string }) {
  const barras = Array.from({ length: 30 }, (_, i) => 1 + ((codigo.charCodeAt(i % codigo.length) + i * 7) % 3));
  return (
    <View style={s.cbBox}>
      <View style={{ flexDirection: "row", height: 64, overflow: "hidden" }}>{barras.map((w, i) => <View key={i} style={{ width: w, marginRight: 1 + ((i + w) % 2), backgroundColor: "#111" }} />)}</View>
      <Text style={s.cbTx}>{codigo}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cor.fundo },
  corpo: { padding: 14, gap: 12, paddingBottom: 28 },
  cab: { backgroundColor: cor.navy, paddingHorizontal: 14, paddingBottom: 14, flexDirection: "row", alignItems: "center", gap: 8 },
  logo: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  logoTx: { color: cor.logo, fontSize: 22, fontWeight: "700" },
  cabDir: { color: "#fff", fontSize: 14, textAlign: "right", maxWidth: 110, lineHeight: 18 },
  rodape: { backgroundColor: cor.navy, paddingVertical: 14, alignItems: "center" },
  rodapeTx: { color: "#CBD5E1", fontSize: 14 },
  card: { backgroundColor: cor.branco, borderRadius: 14, padding: 14, gap: 10, borderWidth: 1, borderColor: cor.borda },
  rotulo: { fontSize: 13, color: cor.suave },
  secTit: { flexDirection: "row", alignItems: "center", gap: 10 },
  secTx: { fontSize: 19, fontWeight: "700", color: cor.navy },
  selo: { minWidth: 56, paddingVertical: 4, borderRadius: 8, alignItems: "center", alignSelf: "flex-start" },
  seloTx: { color: "#fff", fontWeight: "700", fontSize: 18 },
  sucesso: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: cor.verdeClaro, borderColor: "#86EFAC", borderWidth: 1, borderRadius: 12, padding: 12 },
  sucessoTx: { color: cor.verde, fontSize: 18, fontWeight: "700", flex: 1 },
  botao: { minHeight: 54, borderRadius: 12, alignItems: "center", justifyContent: "center", paddingHorizontal: 16, paddingVertical: 8 },
  bP: { backgroundColor: cor.teal }, bD: { borderWidth: 2, borderColor: cor.vermelho, backgroundColor: cor.branco }, bN: { borderWidth: 2, borderColor: cor.navy, backgroundColor: cor.branco },
  botaoTx: { fontSize: 18, fontWeight: "700" },
  alerta: { backgroundColor: "#FEE2E2", borderColor: cor.vermelho, borderWidth: 1, borderRadius: 12, padding: 12 },
  alertaTx: { color: cor.vermelho, fontSize: 15, fontWeight: "600" },
  linhaC: { flexDirection: "row", alignItems: "center", gap: 8 },
  ledBola: { width: 20, height: 20, borderRadius: 10 },
  grande: { fontSize: 34, fontWeight: "700" }, titulo: { fontSize: 19, fontWeight: "700", color: cor.texto },
  linha: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  texto: { fontSize: 15, color: cor.texto },
  cbBox: { width: 112, backgroundColor: "#FDE68A", borderRadius: 8, padding: 8, alignItems: "center", gap: 2 },
  cbTx: { fontSize: 11, color: "#111", letterSpacing: 1 },
});
