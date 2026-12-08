// Kemia · maquete pick/put-to-light · ESP32 + fita WS2812B + MQTT
// Tópico de comando: <BASE>/endereco/{codigo}/cmd
// Payload: {"cor":"azul","modo":"piscar","timeout_s":300,"canal":3}
//   cor: azul | verde | vermelho | apagado     modo: fixo | piscar
//   canal = led_canal do endereço (posição do LED na fita, 0 a N_LEDS-1)
// Status do ESP: <BASE>/esp32/status  ("online" ao conectar, "offline" se cair)
// Bibliotecas: PubSubClient, ArduinoJson, Adafruit NeoPixel.
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <Adafruit_NeoPixel.h>

// ---------- Rede ----------
const char* WIFI_SSID  = "Wokwi-GUEST";   // na bancada: o Wi-Fi do celular ou da escola (não envie a senha ao GitHub)
const char* WIFI_PASS  = "";
const int   WIFI_CANAL = 6;               // Wokwi: 6 (conecta mais rápido). Na bancada: 0 (automático)

const char*    MQTT_HOST = "broker.hivemq.com";
const uint16_t MQTT_PORT = 1883;
const char*    BASE      = "noite/kemia"; // tem que ser igual ao MQTT_TOPIC_BASE da API (Vercel)

// ---------- LEDs ----------
#define PIN_LEDS 5
#define N_LEDS   10
#define BRILHO   120                      // 0 a 255 (limita corrente e deixa as cores mais equilibradas)
Adafruit_NeoPixel fita(N_LEDS, PIN_LEDS, NEO_GRB + NEO_KHZ800);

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
} est[N_LEDS];

uint32_t corPorNome(const String& n) {
  if (n == "azul")     return COR_AZUL;
  if (n == "verde")    return COR_VERDE;
  if (n == "vermelho") return COR_VERMELHO;
  return 0;                               // "apagado" (ou cor desconhecida)
}

void onMsg(char* topic, byte* pl, unsigned int len) {
  StaticJsonDocument<256> d;
  DeserializationError erro = deserializeJson(d, pl, len);
  if (erro) { Serial.printf("[MQTT] JSON inválido: %s\n", erro.c_str()); return; }

  int canal = d["canal"] | -1;
  if (canal < 0 || canal >= N_LEDS) { Serial.printf("[MQTT] canal inválido: %d (use 0 a %d)\n", canal, N_LEDS - 1); return; }

  String cor  = d["cor"]  | "apagado";
  String modo = d["modo"] | "fixo";
  unsigned long t = (unsigned long)(d["timeout_s"] | 0) * 1000UL;   // RN12: sem confirmação em 5 min o LED apaga

  if (cor != "azul" && cor != "verde" && cor != "vermelho" && cor != "apagado")
    Serial.printf("[MQTT] cor desconhecida \"%s\": apagando o LED %d\n", cor.c_str(), canal);

  est[canal].cor    = corPorNome(cor);
  est[canal].piscar = (modo == "piscar");
  est[canal].temFim = (t > 0);
  est[canal].fim    = millis() + t;
  if (cor == "verde" && modo == "fixo" && t == 0) {                 // RN12: verde fixo por 3 s
    est[canal].temFim = true;
    est[canal].fim    = millis() + 3000;
  }
  Serial.printf("[MQTT] %s -> LED %d: %s, %s, timeout %lus\n", topic, canal, cor.c_str(), modo.c_str(), t / 1000);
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
    if (primeiraVez) {                      // LED 0 pisca verde 1 s: "estou online"
      primeiraVez = false;
      est[0].cor = COR_VERDE; est[0].piscar = false; est[0].temFim = true; est[0].fim = millis() + 1000;
    }
  } else {
    Serial.printf("[MQTT] falhou (estado %d), tenta de novo em 3 s\n", mqtt.state());
  }
}

void atualizarLeds(unsigned long agora) {
  bool fase = (agora / 400) % 2;            // pisca a ~1,25 Hz
  for (int i = 0; i < N_LEDS; i++) {
    if (est[i].temFim && (long)(agora - est[i].fim) >= 0) {   // timeout: apaga
      est[i].cor = 0; est[i].piscar = false; est[i].temFim = false;
    }
    fita.setPixelColor(i, (est[i].piscar && !fase) ? 0 : est[i].cor);
  }
  fita.show();
}

void testeDaFita() {                        // ao ligar: um LED azul por vez, do 0 ao último
  for (int i = 0; i < N_LEDS; i++) {
    fita.clear();
    fita.setPixelColor(i, COR_AZUL);
    fita.show();
    delay(80);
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
  testeDaFita();

  topicoCmd    = String(BASE) + "/endereco/+/cmd";
  topicoStatus = String(BASE) + "/esp32/status";

  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASS, WIFI_CANAL);
  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  mqtt.setCallback(onMsg);
  mqtt.setSocketTimeout(2);
  mqtt.setKeepAlive(30);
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
