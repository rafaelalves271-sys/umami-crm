"use client";

import { useTransition } from "react";
import { excluirPost } from "../../../../conteudo-actions";

export function BotaoExcluirPost({ id, clienteId, titulo }: { id: string; clienteId: string; titulo: string }) {
  const [pendente, iniciar] = useTransition();
  return (
    <button
      type="button"
      disabled={pendente}
      className="text-sm text-vermelho underline"
      onClick={() => {
        if (window.confirm(`Excluir o post "${titulo}" e todas as artes dele? Isso não pode ser desfeito.`)) iniciar(() => excluirPost(id, clienteId));
      }}
    >
      Excluir post
    </button>
  );
}
