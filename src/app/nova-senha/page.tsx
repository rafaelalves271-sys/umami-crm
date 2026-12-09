"use client";

import { useActionState } from "react";
import { salvarNovaSenha } from "../login/actions";
import { Mensagem, TelaMarca } from "@/components/Marca";

export default function NovaSenha() {
  const [estado, acao, pendente] = useActionState(salvarNovaSenha, undefined);
  return (
    <TelaMarca titulo="Criar nova senha">
      <form action={acao} className="space-y-4">
        <div>
          <label className="rotulo" htmlFor="senha">Nova senha</label>
          <input className="campo" id="senha" name="senha" type="password" minLength={8} autoComplete="new-password" required />
        </div>
        <div>
          <label className="rotulo" htmlFor="confirmacao">Repita a senha</label>
          <input className="campo" id="confirmacao" name="confirmacao" type="password" minLength={8} autoComplete="new-password" required />
        </div>
        <Mensagem estado={estado} />
        <button className="btn-primario w-full" disabled={pendente}>Salvar senha</button>
      </form>
    </TelaMarca>
  );
}
