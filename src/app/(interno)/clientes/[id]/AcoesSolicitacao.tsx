"use client";

import { useTransition } from "react";
import { STATUS_SOLICITACAO } from "@/lib/rotulos";
import type { StatusSolicitacao } from "@/lib/tipos";
import { atualizarSolicitacao } from "../../conteudo-actions";

export function AcoesSolicitacao({ id, clienteId, status }: { id: string; clienteId: string; status: StatusSolicitacao }) {
  const [pendente, iniciar] = useTransition();
  return (
    <select
      className="campo w-auto"
      defaultValue={status}
      disabled={pendente}
      onChange={(e) => iniciar(() => atualizarSolicitacao(id, clienteId, e.target.value as StatusSolicitacao))}
    >
      {Object.entries(STATUS_SOLICITACAO).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
    </select>
  );
}
