"use client";

import { useOptimistic, useTransition } from "react";
import { ETAPAS_PRODUCAO, formatarData, hojeIsoData } from "@/lib/rotulos";
import type { Tarefa } from "@/lib/tipos";
import { Campo, FormAcao, Selecao } from "@/components/FormAcao";
import { alternarTarefa, criarTarefa, excluirTarefa } from "../../../../conteudo-actions";

export function Tarefas({
  tarefas,
  postId,
  clienteId,
  equipe,
}: {
  tarefas: Tarefa[];
  postId: string;
  clienteId: string;
  equipe: { id: string; nome: string }[];
}) {
  const [lista, marcar] = useOptimistic(tarefas, (atual, m: { id: string; feita: boolean }) =>
    atual.map((t) => (t.id === m.id ? { ...t, concluida_em: m.feita ? "agora" : null } : t)),
  );
  const [, iniciar] = useTransition();
  const nomes = Object.fromEntries(equipe.map((e) => [e.id, e.nome]));
  const hoje = hojeIsoData();
  const ordem = Object.keys(ETAPAS_PRODUCAO);

  return (
    <div className="cartao p-4">
      <h2 className="mb-2 text-sm font-extrabold">Produção</h2>
      {lista.length === 0 && <p className="mb-2 text-sm text-cinza">Nenhuma tarefa. Divida o trabalho abaixo.</p>}
      <ul className="mb-3 space-y-1">
        {[...lista].sort((a, b) => ordem.indexOf(a.etapa) - ordem.indexOf(b.etapa)).map((t) => {
          const atrasada = !t.concluida_em && t.prazo && t.prazo < hoje;
          return (
            <li key={t.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4 accent-verde"
                checked={!!t.concluida_em}
                onChange={(e) => {
                  const feita = e.target.checked;
                  iniciar(async () => {
                    marcar({ id: t.id, feita });
                    await alternarTarefa(t.id, feita);
                  });
                }}
              />
              <span className={`flex-1 ${t.concluida_em ? "text-cinza line-through" : ""}`}>
                <span className="font-bold">{ETAPAS_PRODUCAO[t.etapa]}</span>
                {t.responsavel_id && nomes[t.responsavel_id] ? ` · ${nomes[t.responsavel_id].split(" ")[0]}` : ""}
                {t.prazo && <span className={atrasada ? "font-bold text-vermelho" : "text-cinza"}> · {formatarData(t.prazo)}</span>}
              </span>
              <button type="button" className="text-xs text-cinza hover:text-vermelho" aria-label="Remover tarefa" onClick={() => iniciar(() => excluirTarefa(t.id))}>×</button>
            </li>
          );
        })}
      </ul>
      <FormAcao acao={criarTarefa} botao="Adicionar" className="space-y-2 border-t border-linha pt-3">
        <input type="hidden" name="post_id" value={postId} />
        <input type="hidden" name="cliente_id" value={clienteId} />
        <div className="grid grid-cols-2 gap-2">
          <Selecao nome="etapa" rotulo="Etapa" opcoes={ETAPAS_PRODUCAO} padrao="roteiro" />
          <Selecao nome="responsavel_id" rotulo="Quem" opcoes={equipe} vazio="—" />
        </div>
        <Campo nome="prazo" rotulo="Prazo" tipo="date" />
      </FormAcao>
    </div>
  );
}
