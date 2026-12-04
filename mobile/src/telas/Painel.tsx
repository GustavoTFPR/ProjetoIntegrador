import React from "react";
import { ScrollView, Text, View } from "react-native";
import { useAlmox } from "../loja.ts";
import { Cabecalho, Card, Rotulo, cor, s } from "../ui.tsx";
import { modoDemo } from "../luz.ts";

// Indicadores do dashboard no celular (o painel completo fica na web). Linha de base: Anexo A.3 (base fictícia).
export function Painel({ voltar }: { voltar: () => void }) {
  const i = useAlmox().indicadores();
  const Kpi = ({ rot, val, base }: { rot: string; val: string; base: string }) => (
    <Card><Rotulo>{rot}</Rotulo><Text style={s.grande}>{val}</Text><Text style={{ fontSize: 13, color: cor.suave }}>{base}</Text></Card>
  );
  return (
    <View style={s.tela}>
      <Cabecalho titulo="Análise por Item" onVoltar={voltar} />
      <ScrollView contentContainerStyle={s.corpo}>
        <Kpi rot="Tempo médio de separação" val={i.tempoMedioMin === null ? "—" : `${i.tempoMedioMin.toFixed(1)} min`} base="Base fictícia (EP): 3h20min por obra" />
        <Kpi rot="Acuracidade (empresa)" val={`${i.acuracidadeEmpresa}%`} base="Indicador oficial da EP (A.3)" />
        <Kpi rot="Acuracidade (amostra de 20 itens)" val={`${i.acuracidadeAmostra}%`} base="Só a amostra do Anexo A.1: 5 de 20 sem divergência" />
        <Kpi rot="Itens não localizados" val={String(i.naoLocalizados)} base="Base fictícia: 17 por mês" />
        <Kpi rot="Devoluções registradas" val={i.devolucoesRegistradasPct === null ? "—" : `${i.devolucoesRegistradasPct}%`} base="Base fictícia: 59% (41% sem registro)" />
        <Kpi rot="Erros barrados (leitura errada)" val={String(i.errosBarrados)} base="RN06 · dupla leitura" />
        <Card>
          <Rotulo>Ocupação por local</Rotulo>
          {i.ocupacao.map((o) => <Text key={o.local} style={s.texto}>{o.local}: {o.ocupados}/{o.total} endereços ({o.pct}%)</Text>)}
        </Card>
        <Text style={{ fontSize: 12, color: cor.suave }}>Dados de uma base fictícia (Anexo A, EP-190). {modoDemo ? "Modo demonstração: luz simulada na tela." : "API conectada: comandos de luz enviados ao MQTT."}</Text>
      </ScrollView>
    </View>
  );
}
