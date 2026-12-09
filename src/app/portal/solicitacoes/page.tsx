import type { Metadata } from "next";
import { exigirCliente } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";
import { STATUS_SOLICITACAO, formatarData } from "@/lib/rotulos";
import type { Solicitacao } from "@/lib/tipos";
import { Campo, FormAcao } from "@/components/FormAcao";
import { abrirSolicitacao } from "../actions";

export const metadata: Metadata = { title: "Pedidos" };

export default async function SolicitacoesPortal() {
  await exigirCliente();
  const supabase = await createClient();
  const { data } = await supabase.from("solicitacoes").select("*").order("created_at", { ascending: false });
  const lista = (data ?? []) as Solicitacao[];
  return (
    <div className="grid gap-6 md:grid-cols-[1fr_320px]">
      <section>
        <h1 className="mb-4 text-2xl font-extrabold">Pedidos para a Umami</h1>
        {lista.length === 0 ? (
          <p className="text-sm text-cinza">Você ainda não fez pedidos.</p>
        ) : (
          <ul className="space-y-3">
            {lista.map((s) => (
              <li key={s.id} className="cartao p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-bold">{s.titulo}</p>
                  <span className={`selo ${s.status === "concluida" ? "bg-verde text-white" : "bg-marfim-escuro"}`}>{STATUS_SOLICITACAO[s.status]}</span>
                </div>
                {s.descricao && <p className="mt-1 text-sm whitespace-pre-line">{s.descricao}</p>}
                <p className="mt-1 text-xs text-cinza">{formatarData(s.created_at, true)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <aside className="cartao h-fit p-4">
        <h2 className="mb-2 font-extrabold">Novo pedido</h2>
        <FormAcao acao={abrirSolicitacao} botao="Enviar pedido">
          <Campo nome="titulo" rotulo="O que você precisa?" obrigatorio placeholder="Post extra para o Dia dos Namorados" />
          <div>
            <label className="rotulo" htmlFor="descricao">Detalhes</label>
            <textarea className="campo min-h-24" id="descricao" name="descricao" />
          </div>
        </FormAcao>
      </aside>
    </div>
  );
}
