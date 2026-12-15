"use client";

import { useState, useTransition } from "react";
import { LinkPublico } from "@/components/LinkPublico";
import { avisarRelatorio, renovarLinkPublico } from "../../conteudo-actions";

export function BotoesRelatorio({ relatorioId, linkPublico, validoAte, expirado }: { relatorioId: string; linkPublico: string; validoAte: string | null; expirado: boolean }) {
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
      <button type="button" className="btn-secundario py-1" disabled={pendente} onClick={() => iniciar(async () => {
        const r = await avisarRelatorio(relatorioId);
        setMsg(r.erro ?? r.ok ?? null);
      })}>{pendente ? "Enviando…" : "Avisar cliente por e-mail"}</button>
      <LinkPublico link={linkPublico} rotulo="Copiar link do relatório" validoAte={validoAte} expirado={expirado} renovar={() => renovarLinkPublico("relatorios", relatorioId)} />
      {msg && <span className="text-cinza">{msg}</span>}
    </div>
  );
}
