"use client";

import { useState } from "react";

/** Copia um texto (por exemplo, um link) para a área de transferência. */
export function BotaoCopiar({ texto, rotulo, secundario }: { texto: string; rotulo: string; secundario?: boolean }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      type="button"
      className={secundario ? "btn-secundario" : "text-sm font-bold text-vermelho underline"}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texto);
          setCopiado(true);
          setTimeout(() => setCopiado(false), 2000);
        } catch {
          window.prompt("Copie o link:", texto);
        }
      }}
    >
      {copiado ? "Link copiado!" : rotulo}
    </button>
  );
}
