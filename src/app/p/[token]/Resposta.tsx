"use client";

import { useActionState, useState } from "react";
import { responderProposta } from "./actions";

export function Resposta({ token }: { token: string }) {
  const [estado, acao, pendente] = useActionState(responderProposta, undefined);
  const [resposta, setResposta] = useState<"aceita" | "recusada" | null>(null);
  if (estado?.ok) return <p className="rounded-2xl bg-verde/15 p-5 text-center font-bold text-verde">{estado.ok}</p>;
  return (
    <form action={acao} className="space-y-3 print:hidden">
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="resposta" value={resposta ?? ""} />
      {resposta && (
        <textarea name="comentario" className="campo min-h-20" placeholder={resposta === "aceita" ? "Algum recado para a equipe? (opcional)" : "Pode contar o motivo? Isso nos ajuda muito. (opcional)"} />
      )}
      {estado?.erro && <p className="text-sm text-vermelho">{estado.erro}</p>}
      {resposta ? (
        <div className="flex flex-wrap gap-3">
          <button className="btn-primario flex-1" disabled={pendente}>{pendente ? "Enviando…" : resposta === "aceita" ? "Confirmar aceite" : "Confirmar recusa"}</button>
          <button type="button" className="btn-secundario" onClick={() => setResposta(null)}>Voltar</button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-primario flex-1 py-3 text-base" onClick={() => setResposta("aceita")}>Aceitar proposta</button>
          <button type="button" className="btn-secundario" onClick={() => setResposta("recusada")}>Recusar</button>
          <button type="button" className="btn-secundario" onClick={() => window.print()}>Baixar PDF</button>
        </div>
      )}
    </form>
  );
}
