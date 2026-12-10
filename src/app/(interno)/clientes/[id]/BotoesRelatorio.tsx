"use client";

import { useState, useTransition } from "react";
import { BotaoCopiar } from "@/components/BotaoCopiar";
import { avisarRelatorio } from "../../conteudo-actions";

export function BotoesRelatorio({ relatorioId, linkPublico }: { relatorioId: string; linkPublico: string }) {
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
      <button type="button" className="btn-secundario py-1" disabled={pendente} onClick={() => iniciar(async () => {
        const r = await avisarRelatorio(relatorioId);
        setMsg(r.erro ?? r.ok ?? null);
      })}>{pendente ? "Enviando…" : "Avisar cliente por e-mail"}</button>
      <BotaoCopiar texto={linkPublico} rotulo="Copiar link do relatório" />
      {msg && <span className="text-cinza">{msg}</span>}
    </div>
  );
}
