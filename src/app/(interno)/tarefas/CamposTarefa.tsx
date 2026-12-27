"use client";

import { useId } from "react";
import type { TarefaDia } from "@/lib/tipos";

type Opcao = { id: string; nome: string };
type OpcaoCliente = Opcao & { avulso: boolean };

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
  // Mantém na lista o cliente da tarefa mesmo que ele não esteja mais entre as opções
  const opcoes = tarefa?.cliente && !clientes.some((c) => c.id === tarefa.cliente!.id) ? [tarefa.cliente, ...clientes] : clientes;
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
        <div>
          <label className="rotulo" htmlFor={`${id}-cliente`}>Cliente (opcional)</label>
          <select className="campo" id={`${id}-cliente`} name="cliente_id" defaultValue={tarefa?.cliente?.id ?? ""}>
            <option value="">Nenhum</option>
            {[
              { titulo: "Clientes mensais", itens: opcoes.filter((c) => !c.avulso) },
              { titulo: "Clientes avulsos", itens: opcoes.filter((c) => c.avulso) },
            ].map((g) => g.itens.length > 0 && (
              <optgroup key={g.titulo} label={g.titulo}>
                {g.itens.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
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
