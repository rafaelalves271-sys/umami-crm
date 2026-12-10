"use client";

import { useState, useTransition } from "react";
import type { EscopoFinanceiro } from "@/lib/rotulos";
import { copiarFixos, excluirGasto, marcarPago } from "../financeiro-actions";

export function BotaoPago({ id, pago }: { id: string; pago: boolean }) {
  const [pendente, iniciar] = useTransition();
  return (
    <button
      type="button"
      disabled={pendente}
      title={pago ? "Marcar como a pagar" : "Marcar como pago"}
      onClick={() => iniciar(() => marcarPago(id, !pago))}
      className={`selo ${pago ? "bg-verde/15 text-verde" : "bg-vermelho/10 text-vermelho"} disabled:opacity-50`}
    >
      {pago ? "Pago" : "A pagar"}
    </button>
  );
}

export function BotaoExcluirGasto({ id, descricao }: { id: string; descricao: string }) {
  const [pendente, iniciar] = useTransition();
  return (
    <button
      type="button"
      disabled={pendente}
      className="text-sm text-cinza underline hover:text-vermelho"
      onClick={() => {
        if (window.confirm(`Excluir o gasto "${descricao}"?`)) iniciar(() => excluirGasto(id));
      }}
    >
      Excluir
    </button>
  );
}

export function BotaoCopiarFixos({ mes, escopo }: { mes: string; escopo: EscopoFinanceiro }) {
  const [pendente, iniciar] = useTransition();
  const [aviso, setAviso] = useState<string>();
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        disabled={pendente}
        className="btn-secundario"
        title="Copia para este mês os gastos marcados como fixos no mês anterior"
        onClick={() => iniciar(async () => {
          const r = await copiarFixos(mes, escopo);
          setAviso(r.erro ?? r.ok);
        })}
      >
        {pendente ? "Copiando…" : "Trazer fixos do mês anterior"}
      </button>
      {aviso && <span className="text-sm text-cinza">{aviso}</span>}
    </span>
  );
}
