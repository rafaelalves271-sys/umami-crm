"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import type { TarefaDia } from "@/lib/tipos";
import { alternarTarefaDia, excluirTarefaDia } from "../tarefas-actions";

export function ItemTarefa({ tarefa, detalhe, editar }: { tarefa: TarefaDia; detalhe: React.ReactNode; editar: React.ReactNode }) {
  const [feita, marcar] = useOptimistic(!!tarefa.concluida_em);
  const [pendente, iniciar] = useTransition();
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <input
        type="checkbox"
        className="h-5 w-5 shrink-0 accent-verde"
        aria-label={`Feita: ${tarefa.descricao}`}
        checked={feita}
        disabled={pendente}
        onChange={(e) => {
          const valor = e.target.checked;
          iniciar(async () => {
            marcar(valor);
            await alternarTarefaDia(tarefa.id, valor);
          });
        }}
      />
      <div className="min-w-0 flex-1">
        <p className={`font-bold break-words ${feita ? "text-cinza line-through" : ""}`}>{tarefa.descricao}</p>
        <p className="text-sm text-cinza">
          {tarefa.cliente && <><Link className="underline" href={`/clientes/${tarefa.cliente.id}`}>{tarefa.cliente.nome}</Link>{tarefa.cliente.avulso && " (avulso)"} · </>}
          {detalhe}
        </p>
      </div>
      {editar}
      <button
        type="button"
        disabled={pendente}
        className="text-sm text-cinza underline hover:text-vermelho"
        onClick={() => {
          if (window.confirm(`Excluir a tarefa "${tarefa.descricao}"?`)) iniciar(() => excluirTarefaDia(tarefa.id));
        }}
      >
        Excluir
      </button>
    </li>
  );
}
