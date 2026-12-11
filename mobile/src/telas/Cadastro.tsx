import React, { useEffect, useRef, useState } from "react";
import { ScrollView, Text, TextInput, View, Pressable } from "react-native";
import { useAlmox } from "../loja.ts";
import { aoMudarLuz, modoDemo } from "../luz.ts";
import { ErroRegra, type ComandoLuz } from "../almox.ts";
import { Alerta, Botao, Cabecalho, Card, Icone, MaqueteVirtual, Rotulo, Selo, Sucesso, TIPOS, cor, s } from "../ui.tsx";
import { abcPorGiro } from "../../../src/lib/abc.ts";
import type { TipoArmazenagem } from "../../../src/lib/endereco.ts";

// Materiais de exemplo para a simulação (fictícios, como o Anexo A). Todos de prateleira: os endereços
// livres da maquete são de prateleira (o rack de barras já está ocupado nos dados de demonstração).
const EXEMPLOS = [
  { descricao: "Luva de correr PVC 100mm", unidade: "peça", valor: "24,90", consumo: "1100", req: "76", peso: "" },
  { descricao: "Abraçadeira inox 2 polegadas", unidade: "un", valor: "6,50", consumo: "2400", req: "35", peso: "" },
  { descricao: "Fita veda-rosca 18mm x 50m", unidade: "un", valor: "8,90", consumo: "300", req: "12", peso: "" },
];

type Passo = { titulo: string; detalhe?: string; estado: "feito" | "atual" | "erro" | "barrado" };
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Cadastro de materiais: ao salvar, as curvas ABC (giro e valor) são recalculadas com todos os itens.
export function Cadastro({ voltar }: { voltar: () => void }) {
  const a = useAlmox();
  const vazio = { codigo: "", descricao: "", unidade: "un", valor: "", consumo: "", req: "", peso: "" };
  const [f, setF] = useState(vazio);
  const [tipo, setTipo] = useState<TipoArmazenagem>("prateleira");
  const [erro, setErro] = useState<unknown>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [passos, setPassos] = useState<Passo[]>([]);
  const [rodando, setRodando] = useState(false);
  const [luz, setLuz] = useState<ComandoLuz | null>(null);
  const [nSim, setNSim] = useState(0);
  const vivo = useRef(true);
  const set = (k: keyof typeof vazio) => (v: string) => setF({ ...f, [k]: v });
  const num = (v: string) => Number(v.replace(",", ".")) || 0;

  // Mostra na maquete virtual o mesmo comando que vai para o ESP32 (pela API, se configurada).
  useEffect(() => {
    vivo.current = true;
    aoMudarLuz((c) => { if (vivo.current) setLuz(c); });
    return () => { vivo.current = false; aoMudarLuz(() => {}); };
  }, []);

  const dados = (d: typeof vazio, t: TipoArmazenagem) => ({
    codigo: d.codigo, descricao: d.descricao, local: "C1", erp: 0, fisico: 0, tipo: t, unidade: d.unidade || "un",
    valor: num(d.valor), consumo: num(d.consumo), req: Math.floor(num(d.req)), pesoKg: d.peso ? num(d.peso) : undefined,
  });

  const salvar = () => {
    try {
      const it = a.cadastrarItem(dados(f, tipo));
      setOk(`${it.codigo} cadastrado · giro ${it.classeGiro} · valor ${it.classeValor}`); setErro(null); setF(vazio);
    } catch (e) { setErro(e); setOk(null); }
  };

  // Simulação: preenche o formulário, cadastra, mostra a curva ABC, sugere endereço, acende o LED e testa a trava.
  const simular = async () => {
    if (rodando) return;
    setRodando(true); setErro(null); setOk(null); setLuz(null); setPassos([]);
    const lista: Passo[] = [];
    const marcar = (p: Passo) => { lista.push(p); setPassos([...lista]); };
    const concluir = (estado: Passo["estado"], detalhe?: string) => {
      lista[lista.length - 1] = { ...lista[lista.length - 1], estado, detalhe: detalhe ?? lista[lista.length - 1].detalhe };
      setPassos([...lista]);
    };
    try {
      // 1) Formulário preenchido campo a campo
      let n = 301; while (a.itens.has(`MT-0${n}`)) n++;
      const ex = EXEMPLOS[nSim % EXEMPLOS.length];
      const alvo = { ...ex, codigo: `MT-0${n}` };
      marcar({ titulo: "Preenchendo o formulário", estado: "atual" });
      setTipo("prateleira");
      let parcial = { ...vazio };
      for (const k of ["codigo", "descricao", "unidade", "valor", "consumo", "req"] as const) {
        await espera(350); if (!vivo.current) return;
        parcial = { ...parcial, [k]: alvo[k] }; setF(parcial);
      }
      concluir("feito", `${alvo.codigo} · ${alvo.descricao} · ${TIPOS.prateleira}`);

      // 2) Gravação + curvas ABC
      await espera(600); if (!vivo.current) return;
      marcar({ titulo: "Validando e cadastrando", estado: "atual" });
      const it = a.cadastrarItem(dados(parcial, "prateleira"));
      const curva = abcPorGiro([...a.itens.values()]);
      const pos = curva.findIndex((l) => l.codigo === it.codigo);
      concluir("feito", `Curvas ABC recalculadas com ${a.itens.size} itens. Giro: ${pos + 1}º de ${curva.length} em requisições/ano ` +
        `(acumulado ${Math.round(curva[pos].acumulado * 100)}%) → classe ${it.classeGiro}. Valor → classe ${it.classeValor}.`);

      // 3) Sugestão de endereço (RN02 tipo, RN03 classe A perto da saída e nos níveis 2-3, RN07 endereço livre)
      await espera(900); if (!vivo.current) return;
      marcar({ titulo: "Sugerindo endereço na maquete", estado: "atual" });
      let endereco = "";
      try { endereco = a.planoGuarda(it.codigo, 1)[0].endereco; }
      catch (e) { concluir("erro", e instanceof Error ? e.message : String(e)); }
      if (endereco) {
        const e = a.endereco(endereco);
        concluir("feito", `${endereco}: ${TIPOS[e.tipo]}, ${e.distanciaSaidaM} m da saída, nível ${e.nivel} (classe ${it.classeGiro}).`);

        // 4) LED
        await espera(700); if (!vivo.current) return;
        marcar({ titulo: "Acendendo o LED do endereço", estado: "atual" });
        a.acenderLuz(endereco);
        concluir("feito", e.canal >= 0
          ? `Azul piscando no canal ${e.canal}. ${modoDemo ? "Modo demo: só na maquete virtual (configure EXPO_PUBLIC_API_URL para acender a maquete)." : "Comando enviado à API → MQTT → ESP32."}`
          : "Endereço fora da estante: sem LED.");
      }

      // 5) Trava: mesmo código de novo
      await espera(1500); if (!vivo.current) return;
      marcar({ titulo: "Testando a trava: cadastrar o mesmo código de novo", estado: "atual" });
      try { a.cadastrarItem(dados(parcial, "prateleira")); concluir("erro", "Deveria ter sido barrado!"); }
      catch (e) { concluir("barrado", e instanceof ErroRegra ? e.message : String(e)); }

      setF(vazio);
      setOk(`Simulação concluída: ${it.codigo} cadastrado (giro ${it.classeGiro}, valor ${it.classeValor})${endereco ? `, guardar em ${endereco}` : ""}.`);
      setNSim((x) => x + 1);
    } catch (e) {
      concluir("erro", e instanceof Error ? e.message : String(e)); setErro(e);
    } finally {
      if (vivo.current) setRodando(false);
    }
  };

  const campo = (k: keyof typeof vazio, rot: string, teclado?: "numeric") => (
    <View key={k} style={{ gap: 4 }}><Rotulo>{rot}</Rotulo>
      <TextInput value={f[k]} onChangeText={set(k)} keyboardType={teclado} autoCapitalize={k === "codigo" ? "characters" : "sentences"} editable={!rodando}
        style={{ minHeight: 48, borderWidth: 1, borderColor: cor.borda, borderRadius: 10, backgroundColor: rodando ? "#F8FAFC" : "#fff", paddingHorizontal: 12, fontSize: 16 }} /></View>
  );
  const ICONE = { feito: ["check-circle", "#16A34A"], atual: ["progress-clock", cor.azul], erro: ["alert-circle", cor.vermelho], barrado: ["shield-check", "#CA8A04"] } as const;
  return (
    <View style={s.tela}>
      <Cabecalho titulo="Cadastro" onVoltar={voltar} />
      <ScrollView contentContainerStyle={s.corpo} keyboardShouldPersistTaps="handled">
        {ok && <Sucesso texto={ok} />}
        <Alerta erro={erro} />

        <Card estilo={{ borderColor: cor.azul }}>
          <Text style={s.titulo}>Simulação do cadastro</Text>
          <Rotulo>Preenche um material de exemplo, cadastra, recalcula a curva ABC, sugere o endereço, acende o LED e testa a trava de código repetido.</Rotulo>
          <Botao texto={rodando ? "Simulando..." : "Simular cadastro"} icone="play-circle-outline" onPress={simular} desabilitado={rodando} />
          {passos.map((p, i) => (
            <View key={i} style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}>
              <Icone nome={ICONE[p.estado][0]} tam={22} c={ICONE[p.estado][1]} />
              <View style={{ flex: 1 }}>
                <Text style={[s.texto, { fontWeight: "700" }]}>{p.titulo}{p.estado === "barrado" ? " · barrado ✔" : ""}</Text>
                {p.detalhe && <Rotulo>{p.detalhe}</Rotulo>}
              </View>
            </View>
          ))}
          {(passos.length > 0 || luz) && <MaqueteVirtual enderecos={[...a.enderecos.values()]} aceso={luz} />}
        </Card>

        <Card>
          <Text style={s.titulo}>Novo material</Text>
          {campo("codigo", "Código MT (ex.: MT-0301)")}{campo("descricao", "Descrição")}{campo("unidade", "Unidade (un, kg, metro, barra...)")}
          <Rotulo>Tipo de armazenagem (RN02)</Rotulo>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {(Object.keys(TIPOS) as TipoArmazenagem[]).map((t) => (
              <Pressable key={t} onPress={() => !rodando && setTipo(t)} style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 20, borderWidth: 2, borderColor: cor.navy, backgroundColor: tipo === t ? cor.navy : "#fff" }}>
                <Text style={{ color: tipo === t ? "#fff" : cor.navy, fontWeight: "600" }}>{TIPOS[t]}</Text>
              </Pressable>
            ))}
          </View>
          {campo("valor", "Valor unitário (R$)", "numeric")}{campo("consumo", "Consumo anual", "numeric")}
          {campo("req", "Requisições por ano", "numeric")}{campo("peso", "Peso por unidade em kg (opcional)", "numeric")}
          <Botao texto="Cadastrar material" onPress={salvar} desabilitado={rodando} />
        </Card>
        <Text style={s.titulo}>Materiais ({a.itens.size})</Text>
        {[...a.itens.values()].map((i) => (
          <Card key={i.codigo}><View style={s.linha}><View style={{ flex: 1 }}><Text style={s.texto}>{i.descricao}</Text><Rotulo>{i.codigo} · {TIPOS[i.tipo]}</Rotulo></View><Selo classe={i.classeGiro} /></View></Card>
        ))}
      </ScrollView>
    </View>
  );
}
