"use client";

import Link from "next/link";
import { useActionState } from "react";
import { pedirNovaSenha } from "../login/actions";
import { Mensagem, TelaMarca } from "@/components/Marca";

export default function RecuperarSenha() {
  const [estado, acao, pendente] = useActionState(pedirNovaSenha, undefined);
  return (
    <TelaMarca titulo="Recuperar senha">
      <form action={acao} className="space-y-4">
        <div>
          <label className="rotulo" htmlFor="email">E-mail</label>
          <input className="campo" id="email" name="email" type="email" required />
        </div>
        <Mensagem estado={estado} />
        <button className="btn-primario w-full" disabled={pendente}>Enviar link</button>
        <p className="text-center text-sm"><Link className="text-cinza underline" href="/login">Voltar ao login</Link></p>
      </form>
    </TelaMarca>
  );
}
