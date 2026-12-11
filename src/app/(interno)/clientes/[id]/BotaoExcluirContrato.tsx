"use client";

import { useState, useTransition } from "react";
import { excluirContrato } from "../../actions";

export function BotaoExcluirContrato({ id, clienteId, pacote }: { id: string; clienteId: string; pacote: string }) {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        disabled={pendente}
        className="text-sm text-cinza underline hover:text-vermelho disabled:opacity-50"
        onClick={() => {
          const ok = window.confirm(
            `Excluir o contrato "${pacote}"?\n\n` +
              "As mensalidades já pagas e as atrasadas continuam no histórico de pagamentos. " +
              "As mensalidades ainda não pagas que vencem de hoje em diante serão apagadas.\n\n" +
              "Isso não pode ser desfeito.",
          );
          if (!ok) return;
          setErro(null);
          iniciar(async () => {
            const r = await excluirContrato(id, clienteId);
            if (r?.erro) setErro(r.erro);
          });
        }}
      >
        {pendente ? "Excluindo…" : "Excluir"}
      </button>
      {erro && <p className="mt-1 text-sm text-vermelho">{erro}</p>}
    </>
  );
}
