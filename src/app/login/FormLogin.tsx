"use client";

import Link from "next/link";
import { useActionState } from "react";
import { entrar } from "./actions";
import { Mensagem } from "@/components/Marca";

export function FormLogin() {
  const [estado, acao, pendente] = useActionState(entrar, undefined);
  return (
    <form action={acao} className="space-y-4">
      <div>
        <label className="rotulo" htmlFor="email">E-mail</label>
        <input className="campo" id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div>
        <label className="rotulo" htmlFor="senha">Senha</label>
        <input className="campo" id="senha" name="senha" type="password" autoComplete="current-password" required />
      </div>
      <Mensagem estado={estado} />
      <button className="btn-primario w-full" disabled={pendente}>{pendente ? "Entrando…" : "Entrar"}</button>
      <p className="text-center text-sm">
        <Link className="text-cinza underline" href="/recuperar-senha">Esqueci minha senha</Link>
      </p>
    </form>
  );
}
