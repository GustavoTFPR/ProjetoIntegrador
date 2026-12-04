import React, { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useAlmox } from "../loja.ts";
import { Alerta, Botao, Cabecalho, Card, Rotulo, s, cor } from "../ui.tsx";
import { Scanner } from "../Scanner.tsx";
import { Guardar } from "./Guardar.tsx";

// UC07 / RN10: devolução SEMPRE ligada a uma requisição. Sem origem -> "devolução pendente" e não volta ao saldo.
export function Devolver({ voltar }: { voltar: () => void }) {
  const a = useAlmox();
  const [reqId, setReqId] = useState<number | null>(null);
  const [item, setItem] = useState<string | null>(null);
  const [qtd, setQtd] = useState(1);
  const [erro, setErro] = useState<unknown>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  if (guardando && reqId !== null && item) return <Guardar voltar={() => { setGuardando(false); setItem(null); }} devolucao={{ reqId, item, quantidade: qtd }} />;

  const lerItem = (c: string) => {
    try {
      const it = a.item(c); setErro(null); setAviso(null);
      if (reqId === null) { setItem(it.codigo); return; }
      const max = a.devolucaoPossivel(reqId, it.codigo);
      if (max <= 0) { setErro(new Error(`${it.codigo} não foi separado nesta requisição (ou já foi devolvido).`)); return; }
      setItem(it.codigo); setQtd(Math.min(qtd, max));
    } catch (e) { setErro(e); }
  };

  return (
    <View style={s.tela}>
      <Cabecalho titulo="Devolução de Obra" onVoltar={voltar} />
      <ScrollView contentContainerStyle={s.corpo}>
        <Alerta erro={erro} />
        {aviso && <Card estilo={{ borderColor: cor.vermelho }}><Text style={s.texto}>{aviso}</Text></Card>}
        <Card>
          <Rotulo>Requisição de origem</Rotulo>
          {a.requisicoes.filter((r) => r.itens.some((i) => i.separada > 0)).map((r) => (
            <Botao key={r.id} texto={`#${r.id} · ${r.obra}`} tipo={reqId === r.id ? "primario" : "neutro"} onPress={() => { setReqId(r.id); setItem(null); }} />
          ))}
          {a.requisicoes.every((r) => r.itens.every((i) => i.separada === 0)) && <Text style={s.texto}>Nenhuma requisição com material separado ainda.</Text>}
        </Card>
        {!item && <Card><Scanner instrucao="Bipe a etiqueta do item devolvido" onLer={lerItem} /></Card>}
        {item && (
          <Card>
            <Text style={s.titulo}>{a.item(item).descricao}</Text>
            <View style={s.linha}>
              <Botao texto="−" tipo="neutro" onPress={() => setQtd(Math.max(1, qtd - 1))} />
              <Text style={s.grande}>{qtd}</Text>
              <Botao texto="+" tipo="neutro" onPress={() => setQtd(reqId === null ? qtd + 1 : Math.min(a.devolucaoPossivel(reqId, item), qtd + 1))} />
            </View>
            {reqId !== null
              ? <Botao texto="Guardar devolução" onPress={() => setGuardando(true)} />
              : <Botao texto="Sem requisição: marcar pendente" tipo="perigo" onPress={() => { a.registrarPendente(item, qtd); setAviso(`RN10 · ${qtd} un de ${item} ficam em "devolução pendente" e não voltam ao saldo até vincular a requisição.`); setItem(null); }} />}
          </Card>
        )}
      </ScrollView>
    </View>
  );
}
