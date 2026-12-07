import type { NextConfig } from "next";

// CORS liberado nas rotas /api para o app Expo (versão web) e o protótipo chamarem a API publicada.
const config: NextConfig = {
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET,POST,OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "Content-Type, x-usuario" },
        ],
      },
    ];
  },
};

export default config;
