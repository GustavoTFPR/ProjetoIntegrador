// Kemia · maquete pick/put-to-light · ESP32 + fita WS2812B + MQTT
// Tópico de comando: <BASE>/endereco/{codigo}/cmd
// Payload: {"cor":"azul","modo":"piscar","timeout_s":300,"canal":3}
//   cor: azul | verde | vermelho | apagado     modo: fixo | piscar
//   canal = led_canal do endereço no banco = índice na tabela POSICOES abaixo (0 a N_POSICOES-1).
//   Sem "canal" no payload, o firmware procura o endereço do tópico na tabela.
// Status do ESP: <BASE>/esp32/status  ("online" ao conectar, "offline" se cair)
// Bibliotecas: PubSubClient, ArduinoJson, Adafruit NeoPixel.
//
// ---------- A maquete (estante de MDF, 3 prateleiras) ----------
// UMA fita WS2812B de 60 LEDs, em serpentina pela frente das prateleiras (a parte do meio
// passa de cabeça para baixo). Só 3 trechos de 14 LEDs ficam à vista; o resto é a fita
// fazendo a curva de uma prateleira para a outra e fica sempre apagado:
//   LEDs  1 a  6  ignorados  |  7 a 20 trecho 0  |  21 a 26 ignorados  |  27 a 40 trecho 1
//   LEDs 41 a 45  ignorados  | 46 a 59 trecho 2  |  60 ignorado         (contando do 1, a partir do DIN)
// Cada endereço acende um GRUPO de LEDs do trecho (não um LED só), e fica um LED apagado entre
// grupos para o almoxarife ver onde termina uma posição e começa a outra.
//
//            esquerda (saída) ......................... direita (fundo)
//   nível 3  [ C1-A-01-3 ] . [ C1-A-02-3 ] . [ C1-A-03-3 ]    trecho 0 (LEDs 7 a 20)
//   nível 2  [ C1-A-01-2 ] . [ C1-A-02-2 ] . [ C1-A-03-2 ]    trecho 1 (LEDs 27 a 40, invertido)
//   nível 1  [  C2-A-01-1   ] ..  [   C2-A-02-1  ]            trecho 2 (LEDs 46 a 59, rack de barras)
//
// Ao ligar, o ESP32 acende as posições uma a uma (canal 0, 1, 2...) e escreve no Serial
// qual é cada uma. Se a ordem não bater com o desenho, ajuste TRECHOS (nível/invertido) e POSICOES.
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <Adafruit_NeoPixel.h>

// ---------- Rede ----------
const char* WIFI_SSID  = "Wokwi-GUEST";   // na bancada: o Wi-Fi do celular ou da escola (não envie a senha ao GitHub)
const char* WIFI_PASS  = "";
const int   WIFI_CANAL = 6;               // Wokwi: 6 (conecta mais rápido). Na bancada: 0 (automático)

const char*    MQTT_HOST = "broker.emqx.io";     // tem que ser o mesmo broker do MQTT_URL da API (o HiveMQ público ficou instável em 10/12)
const uint16_t MQTT_PORT = 1883;
const char*    BASE      = "noite/kemia"; // tem que ser igual ao MQTT_TOPIC_BASE da API (Vercel)

// ---------- Fita ----------
#define PIN_LEDS        5
#define N_LEDS          60                // a fita inteira, contando os LEDs ignorados
#define LEDS_POR_TRECHO 14
#define N_TRECHOS       3
#define BRILHO          120               // 0 a 255 (limita corrente e deixa as cores mais equilibradas)
Adafruit_NeoPixel fita(N_LEDS, PIN_LEDS, NEO_GRB + NEO_KHZ800);

// Trechos úteis da fita, na ordem a partir do DIN.
// inicio = índice do 1º LED do trecho contando do 0 (LED 7 da fita = índice 6).
// invertido = o sinal (setinha impressa na fita) corre da direita para a esquerda, olhando de frente.
struct Trecho { uint8_t inicio; uint8_t nivel; bool invertido; };
const Trecho TRECHOS[N_TRECHOS] = {
  {  6, 3, false },   // LEDs  7 a 20: prateleira de cima
  { 26, 2, true  },   // LEDs 27 a 40: do meio, de cabeça para baixo (serpentina)
  { 45, 1, false },   // LEDs 46 a 59: de baixo
};

// Posição = endereço da maquete. O índice nesta tabela é o led_canal do banco (supabase/seed.sql).
// de/ate: LEDs do trecho contados da ESQUERDA para a direita, olhando de frente (0 a LEDS_POR_TRECHO-1).
struct Posicao { uint8_t trecho; uint8_t de; uint8_t ate; const char* endereco; };
const Posicao POSICOES[] = {
  { 0,  0,  3, "C1-A-01-3" },   // canal 0
  { 0,  5,  8, "C1-A-02-3" },   // canal 1
  { 0, 10, 13, "C1-A-03-3" },   // canal 2
  { 1,  0,  3, "C1-A-01-2" },   // canal 3
  { 1,  5,  8, "C1-A-02-2" },   // canal 4
  { 1, 10, 13, "C1-A-03-2" },   // canal 5
  { 2,  0,  5, "C2-A-01-1" },   // canal 6  (rack de barras: posições mais largas)
  { 2,  8, 13, "C2-A-02-1" },   // canal 7
};
const int N_POSICOES = sizeof(POSICOES) / sizeof(POSICOES[0]);

// Índice do LED na fita inteira, a partir do trecho e da posição vista de frente.
int ledFisico(uint8_t t, uint8_t i) {
  return TRECHOS[t].inicio + (TRECHOS[t].invertido ? LEDS_POR_TRECHO - 1 - i : i);
}

// Níveis por cor: o azul puro parece mais fraco que o verde, então o verde e o vermelho ficam mais baixos.
// Ajuste olhando a maquete.
uint32_t COR_AZUL, COR_VERDE, COR_VERMELHO;

WiFiClient   wifi;
PubSubClient mqtt(wifi);
String topicoCmd, topicoStatus;

struct Estado {
  uint32_t      cor    = 0;
  bool          piscar = false;
  bool          temFim = false;
  unsigned long fim    = 0;
} est[N_POSICOES];

uint32_t corPorNome(const String& n) {
  if (n == "azul")     return COR_AZUL;
  if (n == "verde")    return COR_VERDE;
  if (n == "vermelho") return COR_VERMELHO;
  return 0;                               // "apagado" (ou cor desconhecida)
}

int canalPorEndereco(const String& codigo) {
  for (int i = 0; i < N_POSICOES; i++) if (codigo == POSICOES[i].endereco) return i;
  return -1;
}

// noite/kemia/endereco/C1-A-02-2/cmd  ->  "C1-A-02-2"
String enderecoDoTopico(const char* topic) {
  String t(topic);
  int ini = t.indexOf("/endereco/");
  if (ini < 0) return "";
  ini += 10;
  int fim = t.indexOf('/', ini);
  return fim < 0 ? t.substring(ini) : t.substring(ini, fim);
}

void onMsg(char* topic, byte* pl, unsigned int len) {
  StaticJsonDocument<256> d;
  DeserializationError erro = deserializeJson(d, pl, len);
  if (erro) { Serial.printf("[MQTT] JSON inválido: %s\n", erro.c_str()); return; }

  String endereco = enderecoDoTopico(topic);
  int canal = d["canal"] | -1;
  if (canal < 0) canal = canalPorEndereco(endereco);            // payload sem canal: usa o tópico
  if (canal < 0 || canal >= N_POSICOES) {
    Serial.printf("[MQTT] %s fora da maquete (canal %d; use 0 a %d)\n", endereco.c_str(), canal, N_POSICOES - 1);
    return;
  }
  if (endereco.length() && endereco != POSICOES[canal].endereco)  // banco e firmware desalinhados
    Serial.printf("[MQTT] AVISO: canal %d é %s no firmware, mas o tópico diz %s. Confira led_canal no banco.\n",
                  canal, POSICOES[canal].endereco, endereco.c_str());

  String cor  = d["cor"]  | "apagado";
  String modo = d["modo"] | "fixo";
  unsigned long t = (unsigned long)(d["timeout_s"] | 0) * 1000UL;   // RN12: sem confirmação em 5 min o LED apaga

  if (cor != "azul" && cor != "verde" && cor != "vermelho" && cor != "apagado")
    Serial.printf("[MQTT] cor desconhecida \"%s\": apagando a posição %d\n", cor.c_str(), canal);

  est[canal].cor    = corPorNome(cor);
  est[canal].piscar = (modo == "piscar");
  est[canal].temFim = (t > 0);
  est[canal].fim    = millis() + t;
  if (cor == "verde" && modo == "fixo" && t == 0) {                 // RN12: verde fixo por 3 s
    est[canal].temFim = true;
    est[canal].fim    = millis() + 3000;
  }
  Serial.printf("[MQTT] %s -> posição %d (%s): %s, %s, timeout %lus\n",
                topic, canal, POSICOES[canal].endereco, cor.c_str(), modo.c_str(), t / 1000);
}

// Reconecta sem travar o loop: os LEDs continuam piscando e os timeouts continuam valendo.
void manterConexao() {
  static bool eraConectado = false;
  static bool primeiraVez = true;
  static unsigned long ultimaTentativa = 0;

  bool wifiOk = (WiFi.status() == WL_CONNECTED);
  if (wifiOk != eraConectado) {
    eraConectado = wifiOk;
    if (wifiOk) Serial.printf("[WiFi] conectado, IP %s\n", WiFi.localIP().toString().c_str());
    else        Serial.println("[WiFi] desconectado (o ESP32 tenta voltar sozinho)");
  }
  static bool mqttEstava = false;
  if (mqttEstava && !mqtt.connected()) {   // mostra o motivo da queda (-4 timeout, -3 conexão perdida...)
    Serial.printf("[MQTT] caiu (estado %d)\n", mqtt.state());
  }
  mqttEstava = mqtt.connected();
  if (!wifiOk || mqtt.connected()) return;

  unsigned long agora = millis();
  if (agora - ultimaTentativa < 3000) return;
  ultimaTentativa = agora;

  String id = "kemia-esp32-" + String((uint32_t)esp_random(), HEX);   // único: dois clientes com o mesmo id se derrubam
  Serial.printf("[MQTT] conectando em %s:%u como %s...\n", MQTT_HOST, MQTT_PORT, id.c_str());
  if (mqtt.connect(id.c_str(), topicoStatus.c_str(), 0, true, "offline")) {
    mqtt.subscribe(topicoCmd.c_str());
    mqtt.publish(topicoStatus.c_str(), "online", true);
    Serial.printf("[MQTT] conectado, assinando %s\n", topicoCmd.c_str());
    if (primeiraVez) {                      // posição 0 fica verde 1 s: "estou online"
      primeiraVez = false;
      est[0].cor = COR_VERDE; est[0].piscar = false; est[0].temFim = true; est[0].fim = millis() + 1000;
    }
  } else {
    Serial.printf("[MQTT] falhou (estado %d), tenta de novo em 3 s\n", mqtt.state());
    mqttEstava = false;
  }
}

void pintarPosicao(int p, uint32_t cor) {
  for (int i = POSICOES[p].de; i <= POSICOES[p].ate; i++) fita.setPixelColor(ledFisico(POSICOES[p].trecho, i), cor);
}

void atualizarLeds(unsigned long agora) {
  bool fase = (agora / 400) % 2;            // pisca a ~1,25 Hz
  fita.clear();                             // LEDs ignorados e separadores ficam sempre apagados
  for (int p = 0; p < N_POSICOES; p++) {
    if (est[p].temFim && (long)(agora - est[p].fim) >= 0) {   // timeout: apaga
      est[p].cor = 0; est[p].piscar = false; est[p].temFim = false;
    }
    pintarPosicao(p, (est[p].piscar && !fase) ? 0 : est[p].cor);
  }
  fita.show();
}

// Ao ligar: acende cada posição em azul, na ordem dos canais, e escreve qual é no Serial.
// Serve para conferir a montagem (ordem dos trechos, trecho invertido, LEDs de cada posição).
void testeDaMaquete() {
  Serial.printf("Teste da maquete: fita de %d LEDs, %d posições\n", N_LEDS, N_POSICOES);
  for (int p = 0; p < N_POSICOES; p++) {
    fita.clear();
    pintarPosicao(p, COR_AZUL);
    fita.show();
    const Posicao& q = POSICOES[p];
    int a = ledFisico(q.trecho, q.de) + 1, b = ledFisico(q.trecho, q.ate) + 1;   // numeração da fita, do 1
    Serial.printf("  canal %d = %s (nível %d, LEDs %d a %d da fita)\n",
                  p, q.endereco, TRECHOS[q.trecho].nivel, min(a, b), max(a, b));
    delay(400);
  }
  fita.clear();
  fita.show();
}

void setup() {
  Serial.begin(115200);
  fita.begin();
  fita.setBrightness(BRILHO);
  COR_AZUL     = fita.Color(0, 0, 255);
  COR_VERDE    = fita.Color(0, 150, 0);
  COR_VERMELHO = fita.Color(220, 0, 0);
  testeDaMaquete();

  topicoCmd    = String(BASE) + "/endereco/+/cmd";
  topicoStatus = String(BASE) + "/esp32/status";

  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASS, WIFI_CANAL);
  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  mqtt.setCallback(onMsg);
  mqtt.setSocketTimeout(2);
  mqtt.setKeepAlive(15);                   // curto: no Wokwi a simulação roda mais devagar que o relógio do broker
  Serial.println("Kemia LED pronto.");
}

void loop() {
  manterConexao();
  if (mqtt.connected()) mqtt.loop();

  static unsigned long ultimo = 0;
  unsigned long agora = millis();
  if (agora - ultimo >= 40) {               // atualiza a fita ~25x por segundo, e não a cada volta do loop
    ultimo = agora;
    atualizarLeds(agora);
  }
}
