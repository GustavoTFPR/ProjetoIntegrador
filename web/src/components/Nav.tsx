"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { gravarMatricula, lerMatricula } from "@/lib/cliente";

const LINKS = [
  ["/", "Painel"], ["/itens", "Itens"], ["/guarda", "Entrada"], ["/requisicoes", "Saída"],
  ["/devolucao", "Devolução"], ["/enderecos", "Endereços"],
] as const;

export function Nav() {
  const path = usePathname();
  const [mat, setMat] = useState("");
  useEffect(() => setMat(lerMatricula()), []);
  return (
    <header className="topo">
      <Link href="/" className="marca">Kemia<span>·</span>Almox</Link>
      <nav>
        {LINKS.map(([href, nome]) => (
          <Link key={href} href={href} className={(href === "/" ? path === "/" : path.startsWith(href)) ? "ativo" : ""}>{nome}</Link>
        ))}
      </nav>
      <label className="matricula">Matrícula
        <input value={mat} inputMode="numeric" maxLength={20} placeholder="ex.: 123456"
          onChange={(e) => { setMat(e.target.value); gravarMatricula(e.target.value.trim()); }} />
      </label>
    </header>
  );
}
