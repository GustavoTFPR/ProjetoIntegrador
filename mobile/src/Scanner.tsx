import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, TextInput, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Botao, cor, s } from "./ui.tsx";

function limparLeitura(valor: string): string {
  const bruto = valor.trim();
  if (!bruto) return "";

  // QRs comuns podem conter JSON, URL ou um prefixo em vez do código isolado.
  try {
    const json = JSON.parse(bruto);
    if (typeof json === "string") return json.trim().toUpperCase();
    const candidato = json.codigo ?? json.code ?? json.id ?? json.item ?? json.endereco;
    if (typeof candidato === "string") return candidato.trim().toUpperCase();
  } catch {}

  const prefixado = bruto.match(/(?:^|[?&;\s])(?:codigo|code|id|item|endereco)=([^?&;\s]+)/i);
  if (prefixado?.[1]) return prefixado[1].trim().toUpperCase();

  try {
    const url = new URL(bruto);
    for (const chave of ["codigo", "code", "id", "item", "endereco"]) {
      const valorUrl = url.searchParams.get(chave);
      if (valorUrl) return valorUrl.trim().toUpperCase();
    }
  } catch {}

  // Quando o QR contém um texto maior, preserva somente códigos conhecidos do sistema.
  const codigoItem = bruto.match(/MT[-\s]?\d{4,5}/i);
  if (codigoItem) return codigoItem[0].replace(/\s/g, "-").replace(/^MT-?/i, "MT-").toUpperCase();
  const endereco = bruto.match(/[A-Z]{1,4}-[A-Z]{1,4}-\d{1,3}-\d{1,3}/i);
  if (endereco) return endereco[0].toUpperCase();

  return bruto.toUpperCase();
}

// Leitura pela câmera (QR e código de barras) com moldura azul e linha de laser.
// A entrada manual é o plano B (rede/luz ruim) e serve para testar no simulador.
export function Scanner({ instrucao, onLer, altura = 240 }: { instrucao?: string; onLer: (codigo: string) => void; altura?: number }) {
  const [perm, pedir] = useCameraPermissions();
  const [manual, setManual] = useState("");
  const [ultimaLeitura, setUltimaLeitura] = useState("");
  const travado = useRef(false);
  const laser = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const anim = Animated.loop(Animated.sequence([
      Animated.timing(laser, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(laser, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    anim.start(); return () => anim.stop();
  }, [laser]);

  const ler = (txt: string) => {
    const c = limparLeitura(txt);
    setUltimaLeitura(c || "Nenhum dado utilizável");
    if (!c || travado.current) return;
    travado.current = true; setTimeout(() => { travado.current = false; }, 1200);   // evita leitura dupla
    onLer(c);
  };
  const y = laser.interpolate({ inputRange: [0, 1], outputRange: [altura * 0.2, altura * 0.8] });

  return (
    <View style={{ gap: 10 }}>
      {instrucao && <Text style={[s.texto, { textAlign: "center", fontSize: 17 }]}>{instrucao}</Text>}
      <View style={[st.camera, { height: altura }]}> 
        {perm?.granted ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ["qr", "code128", "code39", "code93", "ean13", "ean8", "upc_a", "upc_e"] }}
            onBarcodeScanned={({ data }) => ler(data)}
          />
        ) : (
          <View style={st.sem}>
            <Text style={{ color: "#fff", textAlign: "center", marginBottom: 8 }}>A câmera precisa de permissão para ler as etiquetas.</Text>
            <Botao texto="Permitir câmera" onPress={pedir} tipo="neutro" />
          </View>
        )}
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View style={[st.canto, { top: 18, left: 18, borderTopWidth: 4, borderLeftWidth: 4 }]} />
          <View style={[st.canto, { top: 18, right: 18, borderTopWidth: 4, borderRightWidth: 4 }]} />
          <View style={[st.canto, { bottom: 18, left: 18, borderBottomWidth: 4, borderLeftWidth: 4 }]} />
          <View style={[st.canto, { bottom: 18, right: 18, borderBottomWidth: 4, borderRightWidth: 4 }]} />
          <Animated.View style={[st.laser, { transform: [{ translateY: y }] }]} />
        </View>
      </View>
      {ultimaLeitura !== "" && <Text style={{ textAlign: "center", color: cor.suave, fontSize: 13 }}>Última leitura: {ultimaLeitura}</Text>}
      <View style={s.linha}>
        <TextInput value={manual} onChangeText={setManual} autoCapitalize="characters" autoCorrect={false}
          placeholder="Ou digite o código (ex.: C1-A-02-2)" style={st.input} onSubmitEditing={() => { ler(manual); setManual(""); }} />
        <Botao texto="OK" onPress={() => { ler(manual); setManual(""); }} tipo="neutro" />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  camera: { borderRadius: 4, overflow: "hidden", backgroundColor: "#1E293B" },
  sem: { flex: 1, alignItems: "center", justifyContent: "center", padding: 16 },
  canto: { position: "absolute", width: 44, height: 44, borderColor: "#22D3EE" },
  laser: { position: "absolute", left: 14, right: 14, height: 3, backgroundColor: "#EF4444", shadowColor: "#EF4444", shadowOpacity: 0.9, shadowRadius: 6, elevation: 4 },
  input: { flex: 1, minHeight: 50, borderWidth: 1, borderColor: cor.borda, borderRadius: 10, backgroundColor: cor.branco, paddingHorizontal: 12, fontSize: 16 },
});
