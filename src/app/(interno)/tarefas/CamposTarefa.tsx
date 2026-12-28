"use client";

import { useId } from "react";
import { SelecaoCliente, type OpcaoCliente } from "@/components/SelecaoCliente";
import type { TarefaDia } from "@/lib/tipos";

type Opcao = { id: string; nome: string };

/** Campos usados para adicionar e para editar. Os ids são únicos porque há um formulário por tarefa na página. */
export function CamposTarefa({
  tarefa,
  hoje,
  responsavelPadrao,
  clientes,
  equipe,
}: {
  tarefa?: TarefaDia;
  hoje: string;
  responsavelPadrao: string;
  clientes: OpcaoCliente[];
  equipe: Opcao[];
}) {
  const id = useId();
  return (
    <>
      {tarefa && <input type="hidden" name="id" value={tarefa.id} />}
      <div>
        <label className="rotulo" htmlFor={`${id}-descricao`}>O que fazer</label>
        <input
          className="campo"
          id={`${id}-descricao`}
          name="descricao"
          required
          autoComplete="off"
          defaultValue={tarefa?.descricao}
          placeholder="Ex.: agendar sessão, fazer follow-up, criar arte"
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <SelecaoCliente id={`${id}-cliente`} clientes={clientes} atual={tarefa?.cliente} />
        <div>
          <label className="rotulo" htmlFor={`${id}-data`}>Dia</label>
          <input className="campo" id={`${id}-data`} name="data" type="date" required defaultValue={tarefa?.data ?? hoje} />
        </div>
        <div>
          <label className="rotulo" htmlFor={`${id}-quem`}>Quem faz</label>
          <select className="campo" id={`${id}-quem`} name="responsavel_id" defaultValue={tarefa?.responsavel_id ?? responsavelPadrao}>
            {equipe.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
          </select>
        </div>
      </div>
    </>
  );
}
