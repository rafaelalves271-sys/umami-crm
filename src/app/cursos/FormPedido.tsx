"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Mensagem } from "@/components/Marca";
import { pedirProduto } from "./actions";

/** Dados do comprador antes de ir para o pagamento (ou de liberar o e-book grátis). */
export function FormPedido({ produtoId, gratis, children }: { produtoId: string; gratis: boolean; children: React.ReactNode }) {
  const [estado, despachar, pendente] = useActionState(pedirProduto, undefined);
  if (estado?.ok) return <Mensagem estado={estado} />;
  return (
    <form action={despachar} className="space-y-3">
      {children}
      <input type="hidden" name="produto" value={produtoId} />
      <div>
        <label className="rotulo" htmlFor="nome">Seu nome</label>
        <input className="campo" id="nome" name="nome" required autoComplete="name" />
      </div>
      <div>
        <label className="rotulo" htmlFor="email">E-mail (é para ele que enviamos o acesso)</label>
        <input className="campo" id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <div>
        <label className="rotulo" htmlFor="whatsapp">WhatsApp (opcional)</label>
        <input className="campo" id="whatsapp" name="whatsapp" type="tel" autoComplete="tel" placeholder="(71) 99999-9999" />
      </div>
      <label className="flex items-start gap-2 text-sm text-cinza">
        <input type="checkbox" name="aceite" required className="mt-1" />
        <span>
          Li e aceito os <Link href="/cursos/reembolso" target="_blank" className="underline">termos e a política de reembolso</Link> e a{" "}
          <Link href="/cursos/privacidade" target="_blank" className="underline">política de privacidade</Link>.
        </span>
      </label>
      <Mensagem estado={estado} />
      <button className="btn-primario w-full py-3 text-base" disabled={pendente}>
        {pendente ? "Aguarde…" : gratis ? "Quero receber grátis" : "Ir para o pagamento"}
      </button>
      {!gratis && <p className="text-center text-xs text-cinza">Pagamento seguro pelo Mercado Pago: Pix ou cartão em até 12x.</p>}
    </form>
  );
}
