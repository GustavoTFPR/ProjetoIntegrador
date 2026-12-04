// Instância única do almoxarifado no app + hook de leitura reativa.
import { useSyncExternalStore } from "react";
import anexo from "../../data/anexoA.json";
import { criarDemo, enriquecer } from "./demo.ts";
import { enviarLuz } from "./luz.ts";
import type { ItemDef } from "./almox.ts";

export const almox = criarDemo(enriquecer(anexo as ItemDef[]), enviarLuz);
export function useAlmox() {
  useSyncExternalStore(almox.subscribe, almox.getVersao);
  return almox;
}
