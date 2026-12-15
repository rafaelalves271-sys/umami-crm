"use client";

import { useState, useTransition } from "react";
import { BotaoCopiar } from "./BotaoCopiar";

/**
 * Link público (sem login) de uma entrega ou relatório: copiar, ver até quando vale e gerar um novo.
 * `validoAte` e `expirado` vêm calculados do servidor.
 */
export function LinkPublico({
  link,
  rotulo,
  validoAte,
  expirado,
  renovar,
}: {
  link: string;
  rotulo: string;
  validoAte: string | null;
  expirado: boolean;
  renovar: () => Promise<{ ok?: string; erro?: string }>;
}) {
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      {!expirado && <BotaoCopiar texto={link} rotulo={rotulo} />}
      {validoAte && (
        <span className={`text-xs ${expirado ? "font-bold text-vermelho" : "text-cinza"}`}>
          {expirado ? `Link expirou em ${validoAte}` : `Link vale até ${validoAte}`}
        </span>
      )}
      <button
        type="button"
        disabled={pendente}
        className="text-xs text-cinza underline hover:text-preto"
        onClick={() => {
          if (expirado || window.confirm("Gerar um link novo? O link atual para de abrir.")) {
            iniciar(async () => {
              const r = await renovar();
              setMsg(r.erro ?? r.ok ?? null);
            });
          }
        }}
      >
        {pendente ? "Gerando…" : "Gerar novo link"}
      </button>
      {msg && <span className="text-xs text-cinza">{msg}</span>}
    </span>
  );
}
