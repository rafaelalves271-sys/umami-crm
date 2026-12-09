"use client";

import { useTransition } from "react";
import { alternarTarefa } from "../conteudo-actions";

export function CheckTarefa({ id }: { id: string }) {
  const [pendente, iniciar] = useTransition();
  return (
    <button
      type="button"
      title="Marcar como feita"
      aria-label="Marcar como feita"
      disabled={pendente}
      onClick={() => iniciar(() => alternarTarefa(id, true))}
      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 border-verde text-verde hover:bg-verde hover:text-white disabled:opacity-50"
    >
      {pendente ? "…" : "✓"}
    </button>
  );
}
