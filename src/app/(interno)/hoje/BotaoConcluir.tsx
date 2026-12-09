"use client";

import { useTransition } from "react";
import { concluirFollowup } from "../actions";

export function BotaoConcluir({ id }: { id: string }) {
  const [pendente, iniciar] = useTransition();
  return (
    <button
      type="button"
      title="Marcar como feito"
      aria-label="Marcar como feito"
      disabled={pendente}
      onClick={() => iniciar(() => concluirFollowup(id))}
      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-verde text-verde hover:bg-verde hover:text-white disabled:opacity-50"
    >
      {pendente ? "…" : "✓"}
    </button>
  );
}
