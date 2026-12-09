import type { Metadata } from "next";
import Link from "next/link";
import { exigirEquipe } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { STATUS_PROPOSTA, formatarData, formatarMoeda, totaisProposta } from "@/lib/rotulos";
import type { ItemProposta, Proposta } from "@/lib/tipos";

export const metadata: Metadata = { title: "Propostas" };

export default async function Propostas({ searchParams }: PageProps<"/propostas">) {
  await exigirEquipe();
  const { lead } = await searchParams;
  const supabase = await createClient();
  let q = supabase.from("propostas").select("*, itens:proposta_itens(valor, quantidade, recorrencia)").order("created_at", { ascending: false }).limit(200);
  if (typeof lead === "string") q = q.eq("lead_id", lead);
  const { data } = await q;
  const propostas = (data ?? []) as (Proposta & { itens: Pick<ItemProposta, "valor" | "quantidade" | "recorrencia">[] })[];

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-1 text-2xl font-extrabold">Propostas</h1>
      <p className="mb-6 text-sm text-cinza">Para criar uma proposta, abra um lead no Funil e clique em Criar proposta.</p>
      {propostas.length === 0 ? (
        <p className="cartao text-cinza">Nenhuma proposta ainda.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-linha bg-white">
          <table className="w-full text-sm">
            <thead className="border-b border-linha text-left text-xs tracking-wide text-cinza uppercase">
              <tr>
                <th className="px-4 py-3">Restaurante</th>
                <th className="px-4 py-3">Mensal</th>
                <th className="px-4 py-3">Avulso</th>
                <th className="px-4 py-3">Validade</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linha">
              {propostas.map((p) => {
                const t = totaisProposta(p.itens, p.desconto_percentual);
                return (
                  <tr key={p.id} className="hover:bg-marfim/60">
                    <td className="px-4 py-3 font-bold"><Link className="hover:underline" href={`/propostas/${p.id}`}>{p.restaurante}</Link><p className="text-xs font-normal text-cinza">{formatarData(p.created_at)}</p></td>
                    <td className="px-4 py-3">{t.mensalFinal ? formatarMoeda(t.mensalFinal) : "—"}</td>
                    <td className="px-4 py-3">{t.avulsoFinal ? formatarMoeda(t.avulsoFinal) : "—"}</td>
                    <td className="px-4 py-3">{formatarData(p.validade)}</td>
                    <td className="px-4 py-3"><span className={`selo ${STATUS_PROPOSTA[p.status].classe}`}>{STATUS_PROPOSTA[p.status].nome}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
