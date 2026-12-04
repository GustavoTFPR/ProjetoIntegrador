import React from "react";
import { ScrollView, Text, View } from "react-native";
import { Cabecalho, Card, LED, Rotulo, s } from "../ui.tsx";
import { modoDemo } from "../luz.ts";

export function Suporte({ voltar }: { voltar: () => void }) {
  return (
    <View style={s.tela}>
      <Cabecalho titulo="Suporte" onVoltar={voltar} />
      <ScrollView contentContainerStyle={s.corpo}>
        <Card>
          <Text style={s.titulo}>Cores do LED (RN12)</Text>
          {[["azul", "vá até este endereço"], ["verde", "confirmado (3 s)"], ["vermelho", "endereço ou item errado: operação bloqueada"], ["apagado", "sem tarefa; também apaga após 5 min sem confirmação"]].map(([c, t]) => (
            <View key={c} style={s.linhaC}><View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: LED[c].cor }} /><Text style={[s.texto, { flex: 1 }]}>{LED[c].nome.split(" ")[0]}: {t}</Text></View>
          ))}
        </Card>
        <Card>
          <Text style={s.titulo}>Se a leitura falhar</Text>
          <Text style={s.texto}>Aproxime a etiqueta, melhore a luz ou digite o código no campo abaixo da câmera. Toda entrada e saída exige ler o endereço e o item (dupla leitura).</Text>
        </Card>
        <Card>
          <Rotulo>Conexão</Rotulo>
          <Text style={s.texto}>{modoDemo ? "Modo demonstração: LED simulado na tela (sem API)." : "API conectada: comandos de LED enviados ao MQTT."}</Text>
          <Rotulo>Dados: base fictícia (Anexo A, EP-190). Versão 0.1.0</Rotulo>
        </Card>
      </ScrollView>
    </View>
  );
}
