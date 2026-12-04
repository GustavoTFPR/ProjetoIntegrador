import React, { useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import { useAlmox } from "../loja.ts";
import { Botao, Cabecalho, Card, Rotulo, cor, s } from "../ui.tsx";

// UC08: busca por nome ou código; o LED do endereço pisca (azul) para o almoxarife achar.
export function Localizar({ voltar }: { voltar: () => void }) {
  const a = useAlmox();
  const [q, setQ] = useState("");
  const achados = q.trim().length < 2 ? [] : [...a.itens.values()].filter((i) => (i.codigo + " " + i.descricao).toLowerCase().includes(q.toLowerCase())).slice(0, 8);
  return (
    <View style={s.tela}>
      <Cabecalho titulo="Itens do Estoque" onVoltar={voltar} />
      <ScrollView contentContainerStyle={s.corpo} keyboardShouldPersistTaps="handled">
        <TextInput value={q} onChangeText={setQ} placeholder="Nome ou código (ex.: joelho, MT-0115)" autoCorrect={false}
          style={{ minHeight: 48, borderWidth: 1, borderColor: cor.borda, borderRadius: 10, backgroundColor: cor.branco, paddingHorizontal: 12, fontSize: 16 }} />
        {achados.map((i) => {
          const onde = a.saldos.filter((x) => x.item === i.codigo && x.quantidade > 0).sort((x, y) => x.entradaEm - y.entradaEm);
          return (
            <Card key={i.codigo}>
              <Text style={s.titulo}>{i.descricao}</Text>
              <Rotulo>{i.codigo} · giro {i.classeGiro} · valor {i.classeValor}</Rotulo>
              {onde.length === 0 && <Text style={s.texto}>Sem saldo endereçado.</Text>}
              {onde.map((x) => (
                <View key={x.endereco} style={s.linha}>
                  <Text style={[s.titulo, { color: cor.azul }]}>{x.endereco} · {x.quantidade}</Text>
                  <Botao texto="Acender LED" tipo="neutro" onPress={() => a.acenderLuz(x.endereco)} />
                </View>
              ))}
            </Card>
          );
        })}
      </ScrollView>
    </View>
  );
}
