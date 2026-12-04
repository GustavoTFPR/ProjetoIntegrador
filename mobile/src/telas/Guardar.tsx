import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import { useAlmox } from "../loja.ts";
import { Alerta, Botao, Cabecalho, Card, CodigoBarras, Icone, LED, Secao, Selo, Sucesso, TIPOS, cor, pl, s } from "../ui.tsx";
import { Scanner } from "../Scanner.tsx";
import { ErroRegra } from "../almox.ts";
import { parseEndereco } from "../../../src/lib/endereco.ts";

// Entrada de produtos (UC04): bipa o item -> quantidade recebida -> endereço recomendado (LED azul) -> bipa o endereço.
// Se a quantidade não cabe em um endereço, o plano divide e mostra o "Próximo Endereço" (RN08).
export function Guardar({ voltar, devolucao }: { voltar: () => void; devolucao?: { reqId: number; item: string; quantidade: number } }) {
  const a = useAlmox();
  const [item, setItem] = useState<string | null>(devolucao?.item ?? null);
  const [vol, setVol] = useState(String(devolucao?.quantidade ?? 1));
  const [und, setUnd] = useState("1");
  const [feitas, setFeitas] = useState(0);
  const [fixo, setFixo] = useState<ReturnType<typeof a.planoGuarda> | null>(null);
  const [cam, setCam] = useState(false);
  const [erro, setErro] = useState<unknown>(null);
  const [fim, setFim] = useState<string | null>(null);
  const [led, setLed] = useState("azul");

  const it = item ? a.item(item) : null;
  const total = (Math.floor(Number(vol)) || 0) * (Math.floor(Number(und)) || 0);
  const calc = useMemo(() => {
    if (!it || total <= 0) return { plano: [] as ReturnType<typeof a.planoGuarda>, erro: null as unknown };
    try { return { plano: a.planoGuarda(it.codigo, total), erro: null as unknown }; } catch (e) { return { plano: [], erro: e }; }
  }, [it?.codigo, total, a.versao]);
  const plano = fixo ?? calc.plano;
  const atual = plano[feitas], proximo = plano[feitas + 1];
  const un = it?.unidade;

  useEffect(() => { if (atual && !fim) { a.indicarLuz(atual.endereco); setLed("azul"); } }, [atual?.endereco]);

  const reiniciar = () => { setItem(null); setFeitas(0); setFixo(null); setCam(false); setErro(null); setFim(null); setVol("1"); setUnd("1"); };
  const lerItem = (c: string) => { try { setItem(a.item(c).codigo); setErro(null); } catch (e) { setErro(e); } };
  const lerEndereco = (c: string) => {
    if (!it || !atual) return;
    try {
      a.guardar({ item: it.codigo, quantidade: atual.destinada, indicado: atual.endereco, lido: c, tipo: devolucao ? "devolucao" : "entrada", requisicaoId: devolucao?.reqId });
      setCam(false); setErro(null); setLed("verde");
      if (!fixo) setFixo(plano);
      if (feitas + 1 >= plano.length) setFim(`${total} ${pl(un, total)} de ${it.codigo} guardados.`); else setFeitas(feitas + 1);
    } catch (e) { if (e instanceof ErroRegra && e.rn === "RN06") setLed("vermelho"); setErro(e); }
  };

  const end = atual ? parseEndereco(atual.endereco) : null;
  const trava = feitas > 0 || !!devolucao;   // depois da 1ª porção guardada, a quantidade não muda mais

  return (
    <View style={s.tela}>
      <Cabecalho titulo={devolucao ? "Devolução de Obra" : "Entrada de Produtos"} onVoltar={it && !fim && !devolucao ? reiniciar : voltar} />
      <ScrollView contentContainerStyle={s.corpo} keyboardShouldPersistTaps="handled">
        <Alerta erro={erro ?? calc.erro} />
        {fim && <Card estilo={{ borderColor: cor.verde }}><Sucesso texto={fim} /><Botao texto="Registrar outra entrada" onPress={reiniciar} tipo="neutro" /></Card>}

        {!it && !fim && (
          <>
            <Scanner instrucao={"Posicione o código de barras\ndentro da área de leitura"} onLer={lerItem} altura={300} />
            <View style={{ alignItems: "center", gap: 8, marginTop: 4 }}>
              <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: cor.navy, alignItems: "center", justifyContent: "center" }}><Icone nome="barcode-scan" tam={40} c="#fff" /></View>
              <Text style={{ fontSize: 17, color: cor.navy }}>Aguardando leitura do produto...</Text>
            </View>
          </>
        )}

        {it && !fim && (
          <>
            <Sucesso texto="Produto identificado com sucesso!" />
            <Card>
              <View style={{ flexDirection: "row", gap: 12 }}>
                <CodigoBarras codigo={it.codigo} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={s.titulo}>{it.descricao}</Text>
                  <Text style={s.texto}>Código MT: <Text style={{ fontWeight: "600" }}>{it.codigo}</Text></Text>
                  <Text style={s.texto}>Unidade de medida: <Text style={{ fontWeight: "600" }}>{un}</Text></Text>
                  <Text style={s.texto}>Armazenagem: <Text style={{ fontWeight: "600" }}>{TIPOS[it.tipo]}</Text></Text>
                  <View style={s.linhaC}><Text style={s.texto}>Classificação ABC:</Text><Selo classe={it.classeGiro} /></View>
                </View>
              </View>
            </Card>

            <Secao icone="cube-outline" titulo="Quantidade Recebida" fundo="#F8FAFC">
              <View style={s.linha}>
                <View style={{ flex: 1 }}><Text style={s.rotulo}>Quantidade de volumes</Text><TextInput style={campo} value={vol} onChangeText={setVol} keyboardType="number-pad" editable={!trava} /></View>
                <View style={{ flex: 1 }}><Text style={s.rotulo}>Unidades por volume</Text><TextInput style={campo} value={und} onChangeText={setUnd} keyboardType="number-pad" editable={!trava} /></View>
              </View>
              <View style={s.linha}>
                <View style={[mini, { flex: 1 }]}><Icone nome="package-variant" tam={30} c={cor.suave} /><View><Text style={s.rotulo}>Quantidade total recebida</Text><Text style={s.titulo}>{total} {pl(un, total)}</Text></View></View>
                <View style={[mini, { flex: 1 }]}><Icone nome="weight-kilogram" tam={30} c={cor.suave} /><View><Text style={s.rotulo}>Peso total (estimado)</Text><Text style={s.titulo}>{it.pesoKg ? `${total * it.pesoKg} kg` : "não cadastrado"}</Text></View></View>
              </View>
            </Secao>

            {atual && end && (
              <Secao icone="map-marker" titulo="Endereço Atual Recomendado" fundo={cor.azulClaro}>
                <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
                  <View style={{ flex: 1.2, backgroundColor: cor.azul, borderRadius: 8, paddingVertical: 14, alignItems: "center" }}><Text style={{ color: "#fff", fontSize: 26, fontWeight: "700" }}>{atual.endereco}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.texto}>Local: {end.local}</Text><Text style={s.texto}>Rua: {end.rua}</Text>
                    <Text style={s.texto}>Prateleira: {String(end.prateleira).padStart(2, "0")}</Text><Text style={s.texto}>Nível: {end.nivel}</Text>
                  </View>
                </View>
                <View style={{ gap: 8 }}>
                  <View style={mini}><Icone nome="database" tam={26} c={cor.suave} /><View><Text style={s.rotulo}>Capacidade disponível</Text><Text style={s.titulo}>{atual.disponivel} {pl(un, atual.disponivel)}</Text></View></View>
                  <View style={mini}><Icone nome="cube-outline" tam={26} c={cor.suave} /><View><Text style={s.rotulo}>Quantidade destinada</Text><Text style={s.titulo}>{atual.destinada} {pl(un, atual.destinada)}</Text></View></View>
                  <View style={mini}><View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: LED[led].cor }} /><View><Text style={s.rotulo}>Status do LED</Text><Text style={s.titulo}>{LED[led].nome}</Text><Text style={s.rotulo}>Aguardando confirmação</Text></View></View>
                </View>
              </Secao>
            )}

            {atual && (
              <Secao icone="barcode-scan" titulo="Confirmação da Armazenagem" fundo={cor.verdeClaro}>
                <Text style={s.texto}>Escaneie a etiqueta do endereço indicado.</Text>
                {cam ? <Scanner onLer={lerEndereco} altura={240} /> : <Botao texto="Abrir Câmera" sub="Ler etiqueta do endereço" icone="camera" onPress={() => setCam(true)} />}
              </Secao>
            )}

            {proximo && (
              <Card>
                <Text style={s.titulo}>Próximo Endereço <Text style={{ fontWeight: "400" }}>(se houver)</Text></Text>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <View style={[mini, { flex: 1, justifyContent: "center" }]}><Text style={s.titulo}>{proximo.endereco}</Text></View>
                  <View style={[mini, { flex: 1 }]}><Icone nome="cube-outline" tam={26} c={cor.suave} /><View><Text style={s.rotulo}>Quantidade restante</Text><Text style={s.titulo}>{plano.slice(feitas + 1).reduce((t, p) => t + p.destinada, 0)} {pl(un, 2)}</Text></View></View>
                </View>
              </Card>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}
const campo = { minHeight: 50, borderWidth: 1, borderColor: cor.borda, borderRadius: 10, backgroundColor: "#fff", paddingHorizontal: 12, fontSize: 20, fontWeight: "700" as const, marginTop: 4 };
const mini = { flexDirection: "row" as const, alignItems: "center" as const, gap: 10, backgroundColor: "#fff", borderRadius: 10, padding: 10 };
