import React, { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useAlmox } from "../loja.ts";
import { Alerta, Botao, Cabecalho, Card, LedVirtual, Rotulo, cor, s } from "../ui.tsx";
import { Scanner } from "../Scanner.tsx";
import { ErroRegra, type Passo } from "../almox.ts";

const CINCO_MIN = 5 * 60 * 1000;   // RN12

// UC06: o app guia item a item. Endereço indicado pelo FIFO (RN07), dupla leitura (RN06): endereço e depois item.
export function Separar({ voltar }: { voltar: () => void }) {
  const a = useAlmox();
  const [reqId, setReqId] = useState<number | null>(null);
  const [passo, setPasso] = useState<Passo | null>(null);
  const [etapa, setEtapa] = useState<"endereco" | "item">("endereco");
  const [enderecoLido, setEnderecoLido] = useState("");
  const [erro, setErro] = useState<unknown>(null);
  const [led, setLed] = useState("apagado");

  const avancar = (id: number) => {
    const p = a.proximoPasso(id);
    setPasso(p); setEtapa("endereco"); setEnderecoLido("");
    if (p && p.endereco) { a.iniciarPasso(id, p); setLed("azul"); } else setLed("apagado");
  };
  const abrir = (id: number) => { setReqId(id); setErro(null); avancar(id); };

  // RN12: 5 min sem confirmação -> LED apaga e a tarefa fica "não concluída".
  useEffect(() => {
    if (reqId === null || !passo?.endereco) return;
    const t = setTimeout(() => { a.expirar(reqId, passo.endereco); setLed("apagado"); setPasso(null); setErro(new ErroRegra("RN12", "5 min sem confirmação: LED apagado e tarefa não concluída.")); }, CINCO_MIN);
    return () => clearTimeout(t);
  }, [reqId, passo?.endereco, passo?.reqItem.separada]);

  const ler = (c: string) => {
    if (reqId === null || !passo) return;
    try {
      if (etapa === "endereco") {
        if (c !== passo.endereco) { a.confirmarPasso(reqId, passo, c, ""); return; }  // dispara RN06 e conta o erro
        setEnderecoLido(c); setEtapa("item"); setErro(null);
      } else {
        a.confirmarPasso(reqId, passo, enderecoLido, c); setLed("verde"); setErro(null);
        setTimeout(() => avancar(reqId), 900);
      }
    } catch (e) { setLed("vermelho"); setErro(e); }
  };

  if (reqId === null) {
    return (
      <View style={s.tela}>
        <Cabecalho titulo="Saída de Produtos" onVoltar={voltar} />
        <ScrollView contentContainerStyle={s.corpo}>
          {a.requisicoes.map((r) => (
            <Card key={r.id}>
              <Text style={s.titulo}>#{r.id} · {r.obra}</Text>
              <Rotulo>{r.itens.length} itens · {r.status.replace("_", " ")}</Rotulo>
              <Botao texto={r.status === "aberta" || r.status === "em_separacao" ? "Separar" : "Ver"} onPress={() => abrir(r.id)} desabilitado={r.status === "concluida" || r.status === "nao_concluida"} />
            </Card>
          ))}
        </ScrollView>
      </View>
    );
  }

  const r = a.req(reqId);
  const feitos = r.itens.filter((i) => i.pulado || i.separada >= i.quantidade).length;

  return (
    <View style={s.tela}>
      <Cabecalho titulo="Saída de Produtos" onVoltar={() => { setReqId(null); setPasso(null); }} />
      <ScrollView contentContainerStyle={s.corpo}>
        <Card>
          <Rotulo>Obra {r.obra}</Rotulo>
          <Text style={s.titulo}>Item {Math.min(feitos + 1, r.itens.length)} de {r.itens.length}</Text>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: "#E5E7EB" }}><View style={{ width: `${(100 * feitos) / r.itens.length}%`, height: 8, borderRadius: 4, backgroundColor: cor.teal }} /></View>
        </Card>
        <Alerta erro={erro} />
        {!passo && (
          <Card estilo={{ borderColor: r.status === "concluida" ? cor.verde : cor.vermelho }}>
            <Text style={[s.titulo, { color: r.status === "concluida" ? cor.verde : cor.vermelho }]}>
              {r.status === "concluida" ? "✓ Requisição concluída" : "Requisição não concluída"}
            </Text>
            {r.iniciadaEm && r.concluidaEm && <Text style={s.texto}>Tempo de separação: {Math.max(1, Math.round((r.concluidaEm - r.iniciadaEm) / 1000))} s</Text>}
            <Botao texto="Voltar às requisições" onPress={() => setReqId(null)} tipo="neutro" />
          </Card>
        )}
        {passo && !passo.endereco && (
          <Card estilo={{ borderColor: cor.vermelho }}>
            <Text style={s.titulo}>{a.item(passo.reqItem.item).descricao}</Text>
            <Text style={s.texto}>Sem saldo endereçado para {passo.reqItem.item}.</Text>
            <Botao texto="Item não localizado" tipo="perigo" onPress={() => { a.naoLocalizado(reqId, passo.reqItem); avancar(reqId); }} />
          </Card>
        )}
        {passo && passo.endereco && (
          <>
            <Card>
              <Rotulo>Pegar ({passo.reqItem.item})</Rotulo>
              <Text style={s.titulo}>{a.item(passo.reqItem.item).descricao}</Text>
              <Text style={{ fontSize: 22, fontWeight: "700" }}>{passo.quantidade} {a.item(passo.reqItem.item).unidade ?? "un"}</Text>
            </Card>
            <Card>
              <Rotulo>LED pisca em azul · entrada mais antiga (FIFO)</Rotulo>
              <Text style={[s.grande, { color: cor.azul }]}>{passo.endereco}</Text>
              <LedVirtual endereco={passo.endereco} corLed={led} />
            </Card>
            <Card><Scanner instrucao={etapa === "endereco" ? "1. Bipe a etiqueta do endereço" : "2. Bipe a etiqueta do item"} onLer={ler} /></Card>
            <Botao texto="Item não localizado" tipo="perigo" onPress={() => { a.naoLocalizado(reqId, passo.reqItem, passo.endereco); avancar(reqId); }} />
          </>
        )}
      </ScrollView>
    </View>
  );
}
