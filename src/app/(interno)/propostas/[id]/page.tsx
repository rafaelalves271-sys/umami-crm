import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirEquipe } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { urlDoSistema } from "@/lib/email";
import { STATUS_PROPOSTA, formatarData, formatarMoeda, totaisProposta } from "@/lib/rotulos";
import type { ItemProposta, Pacote, Proposta } from "@/lib/tipos";
import { Campo, FormAcao } from "@/components/FormAcao";
import { salvarProposta } from "../../propostas-actions";
import { AcoesProposta } from "./AcoesProposta";

export const metadata: Metadata = { title: "Proposta" };

export default async function EditarProposta({ params }: PageProps<"/propostas/[id]">) {
  await exigirEquipe();
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: proposta }, { data: itensData }, { data: pacotesData }] = await Promise.all([
    supabase.from("propostas").select("*").eq("id", id).maybeSingle(),
    supabase.from("proposta_itens").select("*").eq("proposta_id", id).order("ordem"),
    supabase.from("pacotes").select("*").eq("ativo", true).order("ordem").order("nome"),
  ]);
  if (!proposta) notFound();
  const p = proposta as Proposta;
  const itens = (itensData ?? []) as ItemProposta[];
  const pacotes = (pacotesData ?? []) as Pacote[];
  const porPacote = Object.fromEntries(itens.filter((i) => i.pacote_id).map((i) => [i.pacote_id!, i]));
  const t = totaisProposta(itens, p.desconto_percentual);
  const link = `${urlDoSistema()}/p/${p.token}`;
  const zap = `https://wa.me/?text=${encodeURIComponent(`Olá${p.contato_nome ? `, ${p.contato_nome.split(" ")[0]}` : ""}! Segue a proposta da Umami para o ${p.restaurante}: ${link}`)}`;

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/propostas" className="text-sm text-cinza underline">← Propostas</Link>
      <div className="mt-2 mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold">Proposta · {p.restaurante}</h1>
        <span className={`selo ${STATUS_PROPOSTA[p.status].classe}`}>{STATUS_PROPOSTA[p.status].nome}</span>
        {p.visualizada_em && <span className="text-sm text-cinza">aberta pelo cliente em {formatarData(p.visualizada_em, true)}</span>}
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <FormAcao acao={salvarProposta} limparAoSalvar={false} botao="Salvar proposta" className="space-y-4">
          <input type="hidden" name="id" value={p.id} />
          <div className="cartao grid gap-3 md:grid-cols-2">
            <Campo nome="restaurante" rotulo="Restaurante" padrao={p.restaurante} obrigatorio />
            <Campo nome="contato_nome" rotulo="Aos cuidados de" padrao={p.contato_nome} />
            <Campo nome="validade" rotulo="Válida até" tipo="date" padrao={p.validade} />
            <Campo nome="desconto_percentual" rotulo="Desconto (%)" padrao={p.desconto_percentual ? String(p.desconto_percentual).replace(".", ",") : ""} placeholder="0" />
          </div>

          <div className="cartao">
            <h2 className="mb-1 font-extrabold">Pacotes</h2>
            <p className="mb-3 text-sm text-cinza">Marque os pacotes da proposta. O valor pode ser ajustado só para este cliente.</p>
            {pacotes.length === 0 && <p className="text-sm text-vermelho">Nenhum pacote cadastrado. Cadastre em Configurações.</p>}
            <ul className="space-y-3">
              {pacotes.map((pac) => {
                const item = porPacote[pac.id];
                return (
                  <li key={pac.id} className="rounded-xl border border-linha p-3">
                    <label className="flex items-start gap-3">
                      <input type="checkbox" name="pacote" value={pac.id} defaultChecked={!!item} className="mt-1 h-4 w-4 accent-vermelho" />
                      <span className="flex-1">
                        <span className="font-bold">{pac.nome}</span>
                        <span className="text-sm text-cinza"> · {pac.recorrencia === "mensal" ? "mensal" : "avulso"}</span>
                        {pac.itens.length > 0 && <span className="block text-xs text-cinza">{pac.itens.join(" · ")}</span>}
                      </span>
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-3 pl-7">
                      <div>
                        <label className="rotulo" htmlFor={`valor_${pac.id}`}>Valor (R$)</label>
                        <input className="campo" id={`valor_${pac.id}`} name={`valor_${pac.id}`} defaultValue={String(item?.valor ?? pac.valor).replace(".", ",")} />
                      </div>
                      <div>
                        <label className="rotulo" htmlFor={`qtd_${pac.id}`}>Quantidade</label>
                        <input className="campo" id={`qtd_${pac.id}`} name={`qtd_${pac.id}`} type="number" min={1} defaultValue={item?.quantidade ?? 1} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="cartao space-y-3">
            <div>
              <label className="rotulo" htmlFor="observacoes">Mensagem para o cliente</label>
              <textarea className="campo min-h-24" id="observacoes" name="observacoes" defaultValue={p.observacoes ?? ""} placeholder="Ex.: Proposta pensada para o lançamento do novo cardápio de verão." />
            </div>
            <div>
              <label className="rotulo" htmlFor="condicoes">Condições</label>
              <textarea className="campo min-h-24" id="condicoes" name="condicoes" defaultValue={p.condicoes ?? ""} placeholder="Forma de pagamento, prazos, deslocamento…" />
            </div>
          </div>
        </FormAcao>

        <aside className="h-fit space-y-4">
          <div className="cartao p-4">
            <p className="rotulo">Total</p>
            {t.mensal > 0 && <p className="text-2xl font-extrabold">{formatarMoeda(t.mensalFinal)}<span className="text-sm font-normal text-cinza">/mês</span></p>}
            {t.avulso > 0 && <p className="text-lg font-extrabold">{formatarMoeda(t.avulsoFinal)} <span className="text-sm font-normal text-cinza">avulso</span></p>}
            {t.mensal === 0 && t.avulso === 0 && <p className="text-sm text-cinza">Marque os pacotes e salve.</p>}
            {p.desconto_percentual > 0 && <p className="text-xs text-cinza">com {String(p.desconto_percentual).replace(".", ",")}% de desconto</p>}
          </div>
          <AcoesProposta id={p.id} link={link} zap={zap} />
        </aside>
      </div>
    </div>
  );
}
