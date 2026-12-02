// Kemia · maquete pick/put-to-light · ESP32 + fita WS2812B + MQTT
// Tópico:  noite/kemia/endereco/{codigo}/cmd
// Payload: {"cor":"azul","modo":"piscar","timeout_s":300,"canal":3}
//   "canal" = led_canal do endereço (PROPOSTA: a API envia junto, evita tabela duplicada aqui).
// Bibliotecas: PubSubClient, ArduinoJson, Adafruit NeoPixel. (Também roda no Wokwi.)
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <Adafruit_NeoPixel.h>

const char* WIFI_SSID = "SEU_WIFI";
const char* WIFI_PASS = "SUA_SENHA";
const char* MQTT_HOST = "broker.hivemq.com";
const uint16_t MQTT_PORT = 1883;
const char* TOPICO = "noite/kemia/endereco/+/cmd";   // troque "noite/kemia" por algo único da equipe

#define PIN_LEDS 5
#define N_LEDS 10
Adafruit_NeoPixel fita(N_LEDS, PIN_LEDS, NEO_GRB + NEO_KHZ800);
WiFiClient wifi; PubSubClient mqtt(wifi);

struct Estado { uint32_t cor = 0; bool piscar = false; unsigned long fim = 0; unsigned long ate = 0; } est[N_LEDS];

uint32_t corPorNome(const String& n) {
  if (n == "azul") return fita.Color(0, 0, 255);
  if (n == "verde") return fita.Color(0, 255, 0);
  if (n == "vermelho") return fita.Color(255, 0, 0);
  return 0;  // "apagado"
}

void onMsg(char* topic, byte* pl, unsigned int len) {
  StaticJsonDocument<256> d;
  if (deserializeJson(d, pl, len)) return;
  int canal = d["canal"] | -1;
  if (canal < 0 || canal >= N_LEDS) return;
  String cor = d["cor"] | "apagado", modo = d["modo"] | "fixo";
  unsigned long t = (d["timeout_s"] | 0) * 1000UL;   // RN12: sem confirmação em 5 min o LED apaga
  est[canal].cor = corPorNome(cor);
  est[canal].piscar = (modo == "piscar");
  est[canal].fim = t ? millis() + t : 0;
  est[canal].ate = 0;
  if (cor == "verde" && modo == "fixo" && t == 0) est[canal].fim = millis() + 3000;  // RN12: verde 3 s
}

void conectar() {
  while (WiFi.status() != WL_CONNECTED) delay(300);
  while (!mqtt.connected()) { if (mqtt.connect("kemia-esp32")) mqtt.subscribe(TOPICO); else delay(1500); }
}

void setup() {
  fita.begin(); fita.show();
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  mqtt.setServer(MQTT_HOST, MQTT_PORT); mqtt.setCallback(onMsg);
}

void loop() {
  if (!mqtt.connected()) conectar();
  mqtt.loop();
  unsigned long agora = millis();
  bool fase = (agora / 400) % 2;   // pisca a ~1,25 Hz
  for (int i = 0; i < N_LEDS; i++) {
    if (est[i].fim && agora > est[i].fim) { est[i].cor = 0; est[i].piscar = false; est[i].fim = 0; }
    fita.setPixelColor(i, (est[i].piscar && !fase) ? 0 : est[i].cor);
  }
  fita.show();
}
