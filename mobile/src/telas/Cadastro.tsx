import React, { useState } from "react";
import { ScrollView, Text, TextInput, View, Pressable } from "react-native";
import { useAlmox } from "../loja.ts";
import { Alerta, Botao, Cabecalho, Card, Rotulo, Selo, Sucesso, TIPOS, cor, s } from "../ui.tsx";
import type { TipoArmazenagem } from "../../../src/lib/endereco.ts";

// Cadastro de materiais: ao salvar, as curvas ABC (giro e valor) são recalculadas com todos os itens.
export function Cadastro({ voltar }: { voltar: () => void }) {
  const a = useAlmox();
  const vazio = { codigo: "", descricao: "", unidade: "un", valor: "", consumo: "", req: "", peso: "" };
  const [f, setF] = useState(vazio);
  const [tipo, setTipo] = useState<TipoArmazenagem>("prateleira");
  const [erro, setErro] = useState<unknown>(null);
  const [ok, setOk] = useState<string | null>(null);
  const set = (k: keyof typeof vazio) => (v: string) => setF({ ...f, [k]: v });
  const num = (v: string) => Number(v.replace(",", ".")) || 0;

  const salvar = () => {
    try {
      const it = a.cadastrarItem({ codigo: f.codigo, descricao: f.descricao, local: "C1", erp: 0, fisico: 0, tipo, unidade: f.unidade || "un",
        valor: num(f.valor), consumo: num(f.consumo), req: Math.floor(num(f.req)), pesoKg: f.peso ? num(f.peso) : undefined });
      setOk(`${it.codigo} cadastrado · giro ${it.classeGiro} · valor ${it.classeValor}`); setErro(null); setF(vazio);
    } catch (e) { setErro(e); setOk(null); }
  };
  const Campo = ({ k, rot, teclado }: { k: keyof typeof vazio; rot: string; teclado?: "numeric" }) => (
    <View style={{ gap: 4 }}><Rotulo>{rot}</Rotulo>
      <TextInput value={f[k]} onChangeText={set(k)} keyboardType={teclado} autoCapitalize={k === "codigo" ? "characters" : "sentences"}
        style={{ minHeight: 48, borderWidth: 1, borderColor: cor.borda, borderRadius: 10, backgroundColor: "#fff", paddingHorizontal: 12, fontSize: 16 }} /></View>
  );
  return (
    <View style={s.tela}>
      <Cabecalho titulo="Cadastro" onVoltar={voltar} />
      <ScrollView contentContainerStyle={s.corpo} keyboardShouldPersistTaps="handled">
        {ok && <Sucesso texto={ok} />}
        <Alerta erro={erro} />
        <Card>
          <Text style={s.titulo}>Novo material</Text>
          <Campo k="codigo" rot="Código MT (ex.: MT-0301)" /><Campo k="descricao" rot="Descrição" /><Campo k="unidade" rot="Unidade (un, kg, metro, barra...)" />
          <Rotulo>Tipo de armazenagem (RN02)</Rotulo>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {(Object.keys(TIPOS) as TipoArmazenagem[]).map((t) => (
              <Pressable key={t} onPress={() => setTipo(t)} style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 20, borderWidth: 2, borderColor: cor.navy, backgroundColor: tipo === t ? cor.navy : "#fff" }}>
                <Text style={{ color: tipo === t ? "#fff" : cor.navy, fontWeight: "600" }}>{TIPOS[t]}</Text>
              </Pressable>
            ))}
          </View>
          <Campo k="valor" rot="Valor unitário (R$)" teclado="numeric" /><Campo k="consumo" rot="Consumo anual" teclado="numeric" />
          <Campo k="req" rot="Requisições por ano" teclado="numeric" /><Campo k="peso" rot="Peso por unidade em kg (opcional)" teclado="numeric" />
          <Botao texto="Cadastrar material" onPress={salvar} />
        </Card>
        <Text style={s.titulo}>Materiais ({a.itens.size})</Text>
        {[...a.itens.values()].map((i) => (
          <Card key={i.codigo}><View style={s.linha}><View style={{ flex: 1 }}><Text style={s.texto}>{i.descricao}</Text><Rotulo>{i.codigo} · {TIPOS[i.tipo]}</Rotulo></View><Selo classe={i.classeGiro} /></View></Card>
        ))}
      </ScrollView>
    </View>
  );
}
