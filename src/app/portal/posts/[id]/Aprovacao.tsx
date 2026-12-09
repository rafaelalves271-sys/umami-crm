"use client";

import { useActionState, useState } from "react";
import { Mensagem } from "@/components/Marca";
import { decidirArte } from "../../actions";

export function Aprovacao({ versaoId, numero }: { versaoId: string; numero: number }) {
  const [estado, acao, pendente] = useActionState(decidirArte, undefined);
  const [ajuste, setAjuste] = useState(false);

  if (estado?.ok) return <Mensagem estado={estado} />;

  return (
    <form action={acao} className="cartao space-y-3 p-4">
      <input type="hidden" name="versao_id" value={versaoId} />
      <p className="font-extrabold">Versão {numero}: o que achou?</p>
      {!ajuste ? (
        <div className="flex flex-col gap-2">
          <button name="decisao" value="aprovada" className="btn bg-verde text-white hover:bg-verde/90" disabled={pendente}>
            {pendente ? "Enviando…" : "Aprovar"}
          </button>
          <button type="button" className="btn-secundario" onClick={() => setAjuste(true)}>Pedir ajuste</button>
        </div>
      ) : (
        <>
          <div>
            <label className="rotulo" htmlFor="comentario">O que precisa mudar?</label>
            <textarea className="campo min-h-28" id="comentario" name="comentario" required autoFocus placeholder="Ex.: trocar a foto do prato, corrigir o preço para R$ 39,90" />
          </div>
          <div className="flex gap-2">
            <button name="decisao" value="ajuste" className="btn-primario" disabled={pendente}>{pendente ? "Enviando…" : "Enviar pedido"}</button>
            <button type="button" className="btn-secundario" onClick={() => setAjuste(false)}>Voltar</button>
          </div>
        </>
      )}
      <Mensagem estado={estado?.erro ? estado : undefined} />
    </form>
  );
}
