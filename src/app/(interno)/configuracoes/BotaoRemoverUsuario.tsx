"use client";

import { useTransition } from "react";
import { removerUsuario } from "../actions";

export function BotaoRemoverUsuario({ id, nome }: { id: string; nome: string }) {
  const [pendente, iniciar] = useTransition();
  return (
    <button
      type="button"
      disabled={pendente}
      className="text-sm text-cinza underline hover:text-vermelho"
      onClick={() => {
        if (window.confirm(`Remover o acesso de ${nome}?`)) iniciar(() => removerUsuario(id));
      }}
    >
      Remover
    </button>
  );
}
