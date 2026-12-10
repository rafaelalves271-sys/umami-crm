import type { Metadata } from "next";
import Link from "next/link";
import { exigirAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIAS_PESSOAIS_PADRAO, FORMAS_PAGAMENTO, deslocarMes, lerEscopo, type EscopoFinanceiro, formatarData, formatarMoeda, hojeIsoData, lerMes, limitesMes, nomeMes } from "@/lib/rotulos";
import type { CategoriaGasto, Gasto } from "@/lib/tipos";
import { Dialogo } from "@/components/Dialogo";
import { FormAcao } from "@/components/FormAcao";
import { salvarCategoria, salvarGasto } from "../financeiro-actions";
import { BotaoCopiarFixos, BotaoExcluirGasto, BotaoPago } from "./AcoesGasto";

export const metadata: Metadata = { title: "Financeiro" };

const MESES_HISTORICO = 6;

function FormGasto({ g, categorias, dataPadrao, escopo }: { g?: Gasto; categorias: CategoriaGasto[]; dataPadrao: string; escopo: EscopoFinanceiro }) {
  const k = g?.id ?? "novo";
  const opcoes = categorias.filter((c) => c.ativo || c.id === g?.categoria_id);
  return (
    <FormAcao acao={salvarGasto} limparAoSalvar={!g} fecharDialogo>
      {g && <input type="hidden" name="id" value={g.id} />}
      <input type="hidden" name="escopo" value={escopo} />
      <div>
        <label className="rotulo" htmlFor={`descricao-${k}`}>Descrição</label>
        <input className="campo" id={`descricao-${k}`} name="descricao" defaultValue={g?.descricao} required
          placeholder={escopo === "pessoal" ? "Ex.: Conta de luz" : "Ex.: Adobe Creative Cloud"} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="rotulo" htmlFor={`valor-${k}`}>Valor (R$)</label>
          <input className="campo" id={`valor-${k}`} name="valor" inputMode="decimal" required placeholder="0,00"
            defaultValue={g ? Number(g.valor).toFixed(2).replace(".", ",") : undefined} />
        </div>
        <div>
          <label className="rotulo" htmlFor={`data-${k}`}>Data</label>
          <input className="campo" id={`data-${k}`} name="data" type="date" required defaultValue={g?.data ?? dataPadrao} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="rotulo" htmlFor={`categoria-${k}`}>Categoria</label>
          <select className="campo" id={`categoria-${k}`} name="categoria_id" defaultValue={g?.categoria_id ?? ""}>
            <option value="">Sem categoria</option>
            {opcoes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </div>
        <div>
          <label className="rotulo" htmlFor={`forma-${k}`}>Forma de pagamento</label>
          <select className="campo" id={`forma-${k}`} name="forma_pagamento" defaultValue={g?.forma_pagamento ?? ""}>
            <option value="">Não informada</option>
            {Object.entries(FORMAS_PAGAMENTO).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="rotulo" htmlFor={`obs-${k}`}>Observações</label>
        <textarea className="campo min-h-16" id={`obs-${k}`} name="observacoes" defaultValue={g?.observacoes ?? ""} />
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="pago" defaultChecked={g ? g.pago : true} /> Já foi pago</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="fixo" defaultChecked={g?.fixo ?? false} /> Gasto fixo (se repete todo mês)</label>
      </div>
    </FormAcao>
  );
}

function FormCategoria({ c, escopo }: { c?: CategoriaGasto; escopo: EscopoFinanceiro }) {
  const k = c?.id ?? "nova";
  return (
    <FormAcao acao={salvarCategoria} limparAoSalvar={!c} fecharDialogo>
      {c && <input type="hidden" name="id" value={c.id} />}
      <input type="hidden" name="escopo" value={escopo} />
      <div className="grid grid-cols-[1fr_90px] gap-3">
        <div>
          <label className="rotulo" htmlFor={`cat-nome-${k}`}>Nome</label>
          <input className="campo" id={`cat-nome-${k}`} name="nome" defaultValue={c?.nome} required />
        </div>
        <div>
          <label className="rotulo" htmlFor={`cat-ordem-${k}`}>Ordem</label>
          <input className="campo" id={`cat-ordem-${k}`} name="ordem" type="number" defaultValue={c?.ordem ?? 50} />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="ativo" defaultChecked={c ? c.ativo : true} /> Aparece ao lançar gastos</label>
    </FormAcao>
  );
}

export default async function Financeiro({ searchParams }: PageProps<"/financeiro">) {
  const usuario = await exigirAdmin();
  const sp = await searchParams;
  const mes = lerMes(sp.mes);
  const escopo = lerEscopo(sp.aba);
  const pessoal = escopo === "pessoal";
  const url = (m: string) => `/financeiro?${pessoal ? "aba=pessoal&" : ""}mes=${m}`;
  const anterior = deslocarMes(mes, -1);
  const primeiro = deslocarMes(mes, -(MESES_HISTORICO - 1));
  const { inicio, fim } = limitesMes(mes);

  const supabase = await createClient();
  // Na primeira visita à aba Pessoal, cria as categorias pessoais padrão
  if (pessoal) {
    const { count } = await supabase.from("categorias_gasto").select("id", { count: "exact", head: true }).eq("escopo", "pessoal");
    if (count === 0) {
      await supabase.from("categorias_gasto").insert(
        CATEGORIAS_PESSOAIS_PADRAO.map((nome, i) => ({ nome, ordem: i === CATEGORIAS_PESSOAIS_PADRAO.length - 1 ? 99 : i + 1, escopo, dono_id: usuario.id })),
      );
    }
  }
  // O RLS garante que a aba Pessoal só traz as despesas do próprio administrador logado
  const [{ data: dg }, { data: dc }] = await Promise.all([
    supabase.from("gastos").select("*").eq("escopo", escopo).gte("data", limitesMes(primeiro).inicio).lte("data", fim).order("data", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("categorias_gasto").select("*").eq("escopo", escopo).order("ordem").order("nome"),
  ]);
  const todos = (dg ?? []) as Gasto[];
  const categorias = (dc ?? []) as CategoriaGasto[];
  const nomeCategoria = new Map(categorias.map((c) => [c.id, c.nome]));

  const doMes = (m: string) => todos.filter((g) => g.data.startsWith(m));
  const soma = (lista: Gasto[]) => lista.reduce((s, g) => s + Number(g.valor), 0);

  const gastos = doMes(mes);
  const total = soma(gastos);
  const totalAnterior = soma(doMes(anterior));
  const aPagar = soma(gastos.filter((g) => !g.pago));
  const fixos = soma(gastos.filter((g) => g.fixo));
  const variacao = totalAnterior > 0 ? ((total - totalAnterior) / totalAnterior) * 100 : null;

  // Por categoria (mês atual x anterior)
  const chave = (g: Gasto) => g.categoria_id ?? "";
  const ids = [...new Set([...gastos, ...doMes(anterior)].map(chave))];
  const porCategoria = ids
    .map((id) => ({
      id,
      nome: id ? nomeCategoria.get(id) ?? "Categoria removida" : "Sem categoria",
      valor: soma(gastos.filter((g) => chave(g) === id)),
      anterior: soma(doMes(anterior).filter((g) => chave(g) === id)),
    }))
    .sort((a, b) => b.valor - a.valor || b.anterior - a.anterior);
  const maxCategoria = Math.max(1, ...porCategoria.map((c) => c.valor));

  // Histórico dos últimos meses
  const historico = Array.from({ length: MESES_HISTORICO }, (_, i) => {
    const m = deslocarMes(primeiro, i);
    return { mes: m, total: soma(doMes(m)) };
  });
  const maxHistorico = Math.max(1, ...historico.map((h) => h.total));

  const hoje = hojeIsoData();
  const dataPadrao = hoje.startsWith(mes) ? hoje : inicio;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Financeiro</h1>
          <p className="text-sm text-cinza">
            {pessoal ? "Suas despesas pessoais (pessoa física). Só você vê esta aba." : "Gastos da empresa. Só o administrador vê esta área."}
          </p>
          <nav className="mt-3 inline-flex rounded-full border border-linha bg-white p-1 text-sm font-bold">
            <Link href={`/financeiro?mes=${mes}`} className={`rounded-full px-4 py-1.5 ${pessoal ? "text-cinza hover:text-preto" : "bg-preto text-marfim"}`}>Empresa</Link>
            <Link href={`/financeiro?aba=pessoal&mes=${mes}`} className={`rounded-full px-4 py-1.5 ${pessoal ? "bg-preto text-marfim" : "text-cinza hover:text-preto"}`}>Pessoal</Link>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <Link className="btn-secundario" href={url(anterior)} aria-label="Mês anterior">←</Link>
          <span className="min-w-40 text-center font-extrabold capitalize">{nomeMes(mes)}</span>
          <Link className="btn-secundario" href={url(deslocarMes(mes, 1))} aria-label="Próximo mês">→</Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Dialogo botao="+ Novo gasto" titulo={pessoal ? "Nova despesa pessoal" : "Novo gasto da empresa"}>
          <FormGasto categorias={categorias} dataPadrao={dataPadrao} escopo={escopo} />
        </Dialogo>
        <BotaoCopiarFixos mes={mes} escopo={escopo} />
        <a className="btn-secundario" href={`/financeiro/planilha?${pessoal ? "aba=pessoal&" : ""}mes=${mes}`}>Baixar planilha do mês</a>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Numero rotulo={pessoal ? "Total das despesas pessoais" : "Total gasto no mês"} valor={formatarMoeda(total)} destaque />
        <Numero
          rotulo={`Comparado a ${nomeMes(anterior).split(" ")[0]} (${formatarMoeda(totalAnterior)})`}
          valor={variacao == null ? "—" : `${variacao > 0 ? "+" : ""}${variacao.toFixed(0)}%`}
          cor={variacao == null ? "" : variacao > 0 ? "text-vermelho" : "text-verde"}
        />
        <Numero rotulo="Ainda a pagar" valor={formatarMoeda(aPagar)} cor={aPagar > 0 ? "text-vermelho" : ""} />
        <Numero rotulo="Gastos fixos" valor={formatarMoeda(fixos)} />
      </div>

      <div className="grid gap-6 md:grid-cols-[3fr_2fr]">
        <section className="cartao">
          <h2 className="mb-3 font-extrabold">Por categoria</h2>
          {porCategoria.length === 0 ? (
            <p className="text-sm text-cinza">Nenhum gasto lançado neste mês nem no anterior.</p>
          ) : (
            <ul className="space-y-3">
              {porCategoria.map((c) => (
                <li key={c.id || "sem"} className="text-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <span>{c.nome}</span>
                    <span className="font-bold whitespace-nowrap">
                      {formatarMoeda(c.valor)}
                      {total > 0 && <span className="font-normal text-cinza"> · {((c.valor / total) * 100).toFixed(0)}%</span>}
                    </span>
                  </div>
                  <span className="mt-1 block h-2.5 rounded-full bg-marfim">
                    <span className="block h-2.5 rounded-full bg-vermelho" style={{ width: `${(c.valor / maxCategoria) * 100}%` }} />
                  </span>
                  <p className="mt-0.5 text-xs text-cinza">Mês anterior: {formatarMoeda(c.anterior)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="cartao">
          <h2 className="mb-3 font-extrabold">Últimos {MESES_HISTORICO} meses</h2>
          <div className="flex h-44 items-end gap-2">
            {historico.map((h) => (
              <Link key={h.mes} href={url(h.mes)} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${nomeMes(h.mes)}: ${formatarMoeda(h.total)}`}>
                <span className="text-[10px] font-bold text-cinza">{h.total ? formatarMoeda(h.total).replace(/,\d\d$/, "") : ""}</span>
                <span
                  className={`block w-full rounded-t-lg ${h.mes === mes ? "bg-vermelho" : "bg-linha"}`}
                  style={{ height: `${(h.total / maxHistorico) * 75}%`, minHeight: h.total ? 4 : 0 }}
                />
                <span className={`text-xs capitalize ${h.mes === mes ? "font-bold" : "text-cinza"}`}>{nomeMes(h.mes).slice(0, 3)}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      <section>
        <h2 className="mb-2 text-sm font-extrabold tracking-wide text-cinza uppercase">Lançamentos do mês ({gastos.length})</h2>
        {gastos.length === 0 ? (
          <p className="text-sm text-cinza">Nenhum gasto lançado em {nomeMes(mes)}. Use “+ Novo gasto” ou traga os fixos do mês anterior.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-linha bg-white">
            <table className="w-full text-sm">
              <thead className="border-b border-linha text-left text-xs tracking-wide text-cinza uppercase">
                <tr>
                  <th className="px-4 py-2">Data</th>
                  <th className="px-4 py-2">Descrição</th>
                  <th className="px-4 py-2">Categoria</th>
                  <th className="px-4 py-2 text-right">Valor</th>
                  <th className="px-4 py-2">Situação</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-linha">
                {gastos.map((g) => (
                  <tr key={g.id}>
                    <td className="px-4 py-2 whitespace-nowrap">{formatarData(g.data)}</td>
                    <td className="px-4 py-2">
                      <span className="font-bold">{g.descricao}</span>
                      {g.fixo && <span className="selo ml-2 bg-marfim text-cinza">fixo</span>}
                      {(g.forma_pagamento || g.observacoes) && (
                        <p className="text-xs text-cinza">
                          {[g.forma_pagamento ? FORMAS_PAGAMENTO[g.forma_pagamento] : null, g.observacoes].filter(Boolean).join(" · ")}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-2 text-cinza">{g.categoria_id ? nomeCategoria.get(g.categoria_id) : "Sem categoria"}</td>
                    <td className="px-4 py-2 text-right font-bold whitespace-nowrap">{formatarMoeda(Number(g.valor))}</td>
                    <td className="px-4 py-2"><BotaoPago id={g.id} pago={g.pago} /></td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <span className="flex gap-3">
                        <Dialogo botao="Editar" titulo="Editar gasto" classeBotao="text-sm text-cinza underline">
                          <FormGasto g={g} categorias={categorias} dataPadrao={dataPadrao} escopo={escopo} />
                        </Dialogo>
                        <BotaoExcluirGasto id={g.id} descricao={g.descricao} />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-linha">
                <tr>
                  <td className="px-4 py-2 font-extrabold" colSpan={3}>Total</td>
                  <td className="px-4 py-2 text-right font-extrabold whitespace-nowrap">{formatarMoeda(total)}</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-extrabold tracking-wide text-cinza uppercase">Categorias</h2>
          <Dialogo botao="+ Nova categoria" titulo="Nova categoria" classeBotao="btn-secundario">
            <FormCategoria escopo={escopo} />
          </Dialogo>
        </div>
        <ul className="flex flex-wrap gap-2">
          {categorias.map((c) => (
            <li key={c.id} className={`flex items-center gap-2 rounded-full border border-linha bg-white px-3 py-1 text-sm ${c.ativo ? "" : "opacity-50"}`}>
              {c.nome}
              <Dialogo botao="editar" titulo={`Editar ${c.nome}`} classeBotao="text-xs text-cinza underline">
                <FormCategoria c={c} escopo={escopo} />
              </Dialogo>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Numero({ rotulo, valor, destaque, cor = "" }: { rotulo: string; valor: string; destaque?: boolean; cor?: string }) {
  return (
    <div className={`cartao p-4 ${destaque ? "border-vermelho" : ""}`}>
      <p className={`text-2xl font-extrabold ${destaque ? "text-vermelho" : cor}`}>{valor}</p>
      <p className="text-xs text-cinza">{rotulo}</p>
    </div>
  );
}
