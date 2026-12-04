import React, { useEffect, useState } from "react";
import { BackHandler, Pressable, ScrollView, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Cabecalho, Icone, Rodape, cor, s, type NomeIcone } from "./src/ui.tsx";
import { Guardar } from "./src/telas/Guardar.tsx";
import { Separar } from "./src/telas/Separar.tsx";
import { Devolver } from "./src/telas/Devolver.tsx";
import { Localizar } from "./src/telas/Localizar.tsx";
import { Painel } from "./src/telas/Painel.tsx";
import { Cadastro } from "./src/telas/Cadastro.tsx";
import { Suporte } from "./src/telas/Suporte.tsx";
import { modoDemo } from "./src/luz.ts";

type Tela = "menu" | "cadastro" | "entrada" | "devolucao" | "saida" | "itens" | "analise" | "suporte";
const MENU: { id: Tela; titulo: string; sub: string; icone: NomeIcone; fundo: string; c: string }[] = [
  { id: "cadastro", titulo: "Cadastro", sub: "Cadastrar e gerenciar materiais", icone: "file-document-outline", fundo: "#DCFCE7", c: "#16A34A" },
  { id: "entrada", titulo: "Entrada", sub: "Registrar entrada de produtos", icone: "tray-arrow-down", fundo: "#DBEAFE", c: "#1D4ED8" },
  { id: "saida", titulo: "Saída", sub: "Registrar saída de produtos", icone: "tray-arrow-up", fundo: "#FFEDD5", c: "#EA580C" },
  { id: "itens", titulo: "Itens do Estoque", sub: "Consultar itens e saldos", icone: "cube-outline", fundo: "#EDE9FE", c: "#7C3AED" },
  { id: "analise", titulo: "Análise por Item", sub: "Relatórios e indicadores", icone: "chart-bar", fundo: "#FEF9C3", c: "#CA8A04" },
  { id: "suporte", titulo: "Suporte", sub: "Ajuda e manutenção", icone: "headset", fundo: "#CCFBF1", c: "#0F766E" },
];

export default function App() {
  const [tela, setTela] = useState<Tela>("menu");
  const voltar = () => setTela("menu");

  // Botão "voltar" físico/gesto do Android: volta ao menu; no menu, sai do app.
  useEffect(() => {
    const h = BackHandler.addEventListener("hardwareBackPress", () => { if (tela === "menu") return false; setTela("menu"); return true; });
    return () => h.remove();
  }, [tela]);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor={cor.navy} />
      <View style={{ flex: 1 }}>
        {tela === "cadastro" && <Cadastro voltar={voltar} />}
        {tela === "entrada" && <Guardar voltar={voltar} />}
        {tela === "devolucao" && <Devolver voltar={voltar} />}
        {tela === "saida" && <Separar voltar={voltar} />}
        {tela === "itens" && <Localizar voltar={voltar} />}
        {tela === "analise" && <Painel voltar={voltar} />}
        {tela === "suporte" && <Suporte voltar={voltar} />}
        {tela === "menu" && (
          <View style={s.tela}>
            <Cabecalho titulo={modoDemo ? "Modo demo" : "API conectada"} />
            <ScrollView contentContainerStyle={s.corpo}>
              <Text style={{ fontSize: 28, fontWeight: "700", color: cor.navy }}>Bem-vindo(a)!</Text>
              <Text style={{ fontSize: 16, color: cor.suave, marginBottom: 4 }}>Selecione uma opção para continuar.</Text>
              {MENU.map((m) => (
                <Pressable key={m.id} onPress={() => setTela(m.id)} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "#fff", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: cor.borda }}>
                  <View style={{ width: 58, height: 58, borderRadius: 14, backgroundColor: m.fundo, alignItems: "center", justifyContent: "center" }}><Icone nome={m.icone} tam={32} c={m.c} /></View>
                  <View style={{ flex: 1 }}><Text style={{ fontSize: 20, fontWeight: "700", color: cor.navy }}>{m.titulo}</Text><Text style={{ fontSize: 15, color: cor.suave }}>{m.sub}</Text></View>
                  <Icone nome="chevron-right" tam={28} c={cor.suave} />
                </Pressable>
              ))}
              <Pressable onPress={() => setTela("devolucao")} accessibilityRole="button" style={{ padding: 12, alignItems: "center" }}>
                <Text style={{ color: cor.azul, fontSize: 16, fontWeight: "600" }}>Devolução de obra</Text>
              </Pressable>
            </ScrollView>
          </View>
        )}
        <Rodape />
      </View>
    </SafeAreaProvider>
  );
}
