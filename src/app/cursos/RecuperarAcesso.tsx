"use client";

import { useActionState } from "react";
import { Mensagem } from "@/components/Marca";
import { recuperarAcesso } from "./actions";

export function RecuperarAcesso() {
  const [estado, despachar, pendente] = useActionState(recuperarAcesso, undefined);
  if (estado?.ok) return <Mensagem estado={estado} />;
  return (
    <form action={despachar} className="space-y-3">
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 overflow-hidden">
        <input name="site_empresa" tabIndex={-1} autoComplete="off" />
      </div>
      <div>
        <label className="rotulo" htmlFor="email">E-mail usado na compra</label>
        <input className="campo" id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <Mensagem estado={estado} />
      <button className="btn-primario w-full" disabled={pendente}>{pendente ? "Enviando…" : "Receber meu link"}</button>
    </form>
  );
}
