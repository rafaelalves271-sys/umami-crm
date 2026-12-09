"use client";

import { useTransition } from "react";
import { excluirContato } from "../../actions";

export function BotaoExcluirContato({ id, clienteId, nome }: { id: string; clienteId: string; nome: string }) {
  const [pendente, iniciar] = useTransition();
  return (
    <button
      type="button"
      disabled={pendente}
      className="text-sm text-cinza underline hover:text-vermelho"
      onClick={() => {
        if (window.confirm(`Remover o contato ${nome}?`)) iniciar(() => excluirContato(id, clienteId));
      }}
    >
      Remover
    </button>
  );
}
