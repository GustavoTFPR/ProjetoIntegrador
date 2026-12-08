import React, { useEffect, useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import { useAlmox } from "../loja.ts";
import { Alerta, Botao, Cabecalho, Card, LedVirtual, Rotulo, Icone, TIPOS, pl, cor, s } from "../ui.tsx";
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
  const [busca, setBusca] = useState("");
  const [qtd, setQtd] = useState("");

  const avancar = (id: number) => {
    const p = a.proximoPasso(id);
    setPasso(p); setQtd(p ? String(p.quantidade) : ""); setEtapa("endereco"); setEnderecoLido("");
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
        const n = Number(qtd);
        if (!Number.isInteger(n) || n < 1 || n > passo.quantidade) throw new ErroRegra("QTD", `Escolha uma quantidade de 1 a ${passo.quantidade}.`);
        a.confirmarPasso(reqId, passo, enderecoLido, c, n); setLed("verde"); setErro(null);
        setTimeout(() => avancar(reqId), 900);
      }
    } catch (e) { setLed("vermelho"); setErro(e); }
  };

  if (reqId === null) {
    // Uma linha por produto e endereço, em ordem alfabética (FIFO como desempate).
    const q = busca.trim().toLowerCase();
    const linhas = a.saldos
      .filter((x) => x.quantidade > 0)
      .map((x) => ({ ...x, it: a.item(x.item) }))
      .filter((x) => `${x.it.descricao} ${x.item} ${x.endereco}`.toLowerCase().includes(q))
      .sort((x, y) => x.it.descricao.localeCompare(y.it.descricao, "pt-BR") || x.entradaEm - y.entradaEm);
    const resumo = [
      { n: new Set(linhas.map((x) => x.item)).size, t: "Produtos" },
      { n: new Set(linhas.map((x) => x.endereco)).size, t: "Endereços Utilizados" },
      { n: linhas.reduce((soma, x) => soma + x.quantidade, 0), t: "Unidades em Estoque" },
    ];
    const abertas = a.requisicoes.filter((r) => r.status === "aberta" || r.status === "em_separacao");
    const corABC = { A: ["#15803D", "#fff"], B: ["#FBBF24", "#3F1D00"], C: ["#DC2626", "#fff"] };

    return (
      <View style={s.tela}>
        <Cabecalho titulo="Consulta de Estoque" onVoltar={voltar} />
        <ScrollView contentContainerStyle={s.corpo} keyboardShouldPersistTaps="handled">
          {abertas.map((r) => (
            <Botao key={r.id} texto={`Separar #${r.id} · ${r.obra}`} sub={`${r.itens.length} itens`} onPress={() => abrir(r.id)} />
          ))}
          <TextInput value={busca} onChangeText={setBusca} placeholder="Pesquisar produto..." autoCorrect={false}
            style={{ minHeight: 52, borderWidth: 1, borderColor: cor.borda, borderRadius: 12, backgroundColor: cor.branco, paddingHorizontal: 14, fontSize: 17 }} />
          <View style={{ flexDirection: "row", backgroundColor: cor.navy, borderRadius: 10, padding: 10 }}>
            <Text style={{ flex: 1.5, color: "#fff", fontWeight: "700" }}>Produto (A-Z)</Text>
            <Text style={{ flex: 1.1, color: "#fff", fontWeight: "700", textAlign: "center" }}>Endereço</Text>
            <Text style={{ flex: 1, color: "#fff", fontWeight: "700", textAlign: "center" }}>Quantidade</Text>
          </View>
          {linhas.length === 0 && <Text style={s.texto}>Nenhum produto encontrado.</Text>}
          {linhas.map((x) => (
            <View key={`${x.item}-${x.endereco}`} style={[s.card, { flexDirection: "row", alignItems: "center", padding: 10, gap: 6 }]}>
              <View style={{ flex: 1.5 }}>
                <Text style={{ fontSize: 15, fontWeight: "700", color: cor.navy }}>{x.it.descricao}</Text>
                <Text style={s.rotulo}>Código MT: {x.item}</Text>
                <Text style={s.rotulo}>Unidade: {x.it.unidade ?? "un"}</Text>
                <Text style={s.rotulo}>Armazenagem: {TIPOS[x.it.tipo] ?? x.it.tipo}</Text>
              </View>
              <View style={{ flex: 1.1, alignItems: "center", backgroundColor: "#DBEAFE", borderRadius: 8, paddingVertical: 8 }}>
                <Icone nome="map-marker" tam={18} c="#1D4ED8" />
                <Text style={{ fontSize: 13, fontWeight: "700", color: cor.navy }}>{x.endereco}</Text>
              </View>
              <View style={{ flex: 1, alignItems: "center", gap: 6 }}>
                <Text style={{ alignSelf: "stretch", textAlign: "center", backgroundColor: cor.verdeClaro, borderRadius: 8, padding: 6, fontWeight: "700" }}>{x.quantidade} {pl(x.it.unidade, x.quantidade)}</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Text style={s.rotulo}>ABC:</Text>
                  <Text style={{ backgroundColor: corABC[x.it.classeGiro][0], color: corABC[x.it.classeGiro][1], fontWeight: "700", paddingHorizontal: 9, paddingVertical: 2, borderRadius: 6, overflow: "hidden" }}>{x.it.classeGiro}</Text>
                </View>
              </View>
            </View>
          ))}
          <View style={[s.card, { backgroundColor: "#ECFDF5" }]}>
            <View style={s.secTit}><Icone nome="chart-bar" tam={26} c={cor.verde} /><Text style={s.secTx}>Resumo do Estoque</Text></View>
            <View style={{ flexDirection: "row" }}>
              {resumo.map((k) => (
                <View key={k.t} style={{ flex: 1, alignItems: "center" }}>
                  <Text style={{ fontSize: 24, fontWeight: "700", color: cor.navy }}>{k.n.toLocaleString("pt-BR")}</Text>
                  <Text style={[s.rotulo, { textAlign: "center" }]}>{k.t}</Text>
                </View>
              ))}
            </View>
          </View>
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
              <Rotulo>Quantidade a retirar (máximo {passo.quantidade} {pl(a.item(passo.reqItem.item).unidade, passo.quantidade)})</Rotulo>
              <View style={s.linha}>
                <Botao texto="−" tipo="neutro" onPress={() => setQtd(String(Math.max(1, (Number(qtd) || 0) - 1)))} />
                <TextInput value={qtd} onChangeText={(v) => setQtd(v.replace(/\D/g, ""))} keyboardType="number-pad"
                  style={{ flex: 1, minHeight: 54, borderWidth: 1, borderColor: cor.borda, borderRadius: 10, textAlign: "center", fontSize: 24, fontWeight: "700" }} />
                <Botao texto="+" tipo="neutro" onPress={() => setQtd(String(Math.min(passo.quantidade, (Number(qtd) || 0) + 1)))} />
              </View>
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
