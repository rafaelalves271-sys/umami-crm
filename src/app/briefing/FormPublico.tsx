"use client";

import { useActionState } from "react";
import { Mensagem } from "@/components/Marca";
import { enviarBriefingPublico } from "./actions";

export function FormPublico({ children }: { children: React.ReactNode }) {
  const [estado, despachar, pendente] = useActionState(enviarBriefingPublico, undefined);
  if (estado?.ok) {
    return (
      <div className="cartao text-center">
        <p className="text-2xl font-extrabold">Obrigado! 🍽️</p>
        <p className="mt-2">{estado.ok}</p>
      </div>
    );
  }
  return (
    <form action={despachar} className="space-y-6">
      {children}
      <Mensagem estado={estado} />
      <button className="btn-primario w-full py-3 text-base" disabled={pendente}>{pendente ? "Enviando…" : "Enviar briefing"}</button>
    </form>
  );
}
