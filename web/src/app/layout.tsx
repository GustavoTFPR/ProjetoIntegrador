import type { Metadata, Viewport } from "next";
import { Nav } from "@/components/Nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kemia · Almoxarifado guiado por luz",
  description: "Endereçamento com curva ABC, guarda e separação com dupla leitura e LED (Projeto Integrador, SENAI).",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0a1628" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <Nav />
        <main>{children}</main>
        <footer>Base fictícia (Anexo A, EP-190). As empresas são reais; os números não.</footer>
      </body>
    </html>
  );
}
