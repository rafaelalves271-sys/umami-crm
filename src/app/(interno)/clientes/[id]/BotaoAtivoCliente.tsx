"use client";

import { useState, useTransition } from "react";
import { STATUS_CLIENTE } from "@/lib/rotulos";
import type { StatusCliente } from "@/lib/tipos";
import { alterarAtivoCliente } from "../../actions";

/** Chave Ativo/Inativo ao lado do nome do cliente. */
export function BotaoAtivoCliente({ id, nome, status }: { id: string; nome: string; status: StatusCliente }) {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const ativo = status === "ativo";

  function alternar() {
    if (ativo && !window.confirm(`Desativar ${nome}?\n\nOs logins deste cliente deixam de entrar na área do cliente e ele sai da lista de clientes ativos. Nada é apagado: dá para ativar de novo quando quiser.`)) return;
    setErro(null);
    iniciar(async () => {
      const r = await alterarAtivoCliente(id, !ativo);
      if (r?.erro) setErro(r.erro);
    });
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={ativo}
        disabled={pendente}
        onClick={alternar}
        title={ativo ? "Clique para desativar" : "Clique para ativar"}
        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-bold transition disabled:opacity-50 ${ativo ? "border-verde bg-verde/20 text-preto" : "border-linha bg-preto/5 text-cinza"}`}
      >
        <span className={`relative h-4 w-7 rounded-full transition ${ativo ? "bg-verde" : "bg-preto/20"}`}>
          <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${ativo ? "left-3.5" : "left-0.5"}`} />
        </span>
        {pendente ? "Salvando…" : STATUS_CLIENTE[status]}
      </button>
      {erro && <span className="text-xs text-vermelho">{erro}</span>}
    </span>
  );
}
