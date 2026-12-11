import type { Metadata } from "next";
import Link from "next/link";
import { exigirAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { FORMAS_PAGAMENTO, deslocarMes, formatarData, formatarMoeda, hojeIsoData, lerMes, limitesMes, nomeMes } from "@/lib/rotulos";
import type { PagamentoCliente } from "@/lib/tipos";
import { Dialogo } from "@/components/Dialogo";
import { FormAcao } from "@/components/FormAcao";
import { salvarPagamento } from "../pagamentos-actions";
import { BotaoExcluirPagamento, BotaoGerarMensalidades, BotaoLembrete, BotaoRecebido } from "./AcoesPagamento";

export const metadata: Metadata = { title: "Pagamentos" };

type Situacao = "pago" | "pendente" | "atrasado";
const SITUACAO: Record<Situacao, { nome: string; classe: string }> = {
  pago: { nome: "Pago", classe: "bg-verde/15 text-verde" },
  pendente: { nome: "Pendente", classe: "bg-marfim-escuro text-preto" },
  atrasado: { nome: "Atrasado", classe: "bg-vermelho text-marfim" },
};
const situacao = (p: PagamentoCliente, hoje: string): Situacao => (p.pago_em ? "pago" : p.vencimento < hoje ? "atrasado" : "pendente");

function FormPagamento({ p, clientes, dataPadrao }: { p?: PagamentoCliente; clientes: { id: string; nome: string }[]; dataPadrao: string }) {
  const k = p?.id ?? "novo";
  return (
    <FormAcao acao={salvarPagamento} limparAoSalvar={!p} fecharDialogo>
      {p && <input type="hidden" name="id" value={p.id} />}
      <div>
        <label className="rotulo" htmlFor={`cliente-${k}`}>Cliente</label>
        <select className="campo" id={`cliente-${k}`} name="cliente_id" required defaultValue={p?.cliente_id ?? ""}>
          <option value="" disabled>Escolha o cliente</option>
          {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-[1fr_140px] gap-3">
        <div>
          <label className="rotulo" htmlFor={`descricao-${k}`}>Descrição</label>
          <input className="campo" id={`descricao-${k}`} name="descricao" required defaultValue={p?.descricao} placeholder="Ex.: Sessão de fotos do cardápio" />
        </div>
        <div>
          <label className="rotulo" htmlFor={`tipo-${k}`}>Tipo</label>
          <select className="campo" id={`tipo-${k}`} name="tipo" defaultValue={p?.tipo ?? "avulso"}>
            <option value="avulso">Avulso</option>
            <option value="mensalidade">Mensalidade</option>
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="rotulo" htmlFor={`valor-${k}`}>Valor (R$)</label>
          <input className="campo" id={`valor-${k}`} name="valor" inputMode="decimal" required placeholder="0,00"
            defaultValue={p ? Number(p.valor).toFixed(2).replace(".", ",") : undefined} />
        </div>
        <div>
          <label className="rotulo" htmlFor={`vencimento-${k}`}>Vencimento</label>
          <input className="campo" id={`vencimento-${k}`} name="vencimento" type="date" required defaultValue={p?.vencimento ?? dataPadrao} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="rotulo" htmlFor={`forma-${k}`}>Forma de pagamento</label>
          <select className="campo" id={`forma-${k}`} name="forma_pagamento" defaultValue={p?.forma_pagamento ?? ""}>
            <option value="">Não informada</option>
            {Object.entries(FORMAS_PAGAMENTO).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
          </select>
        </div>
        <div>
          <label className="rotulo" htmlFor={`pago-em-${k}`}>Pago em (se já pagou)</label>
          <input className="campo" id={`pago-em-${k}`} name="pago_em" type="date" defaultValue={p?.pago_em ?? ""} />
        </div>
      </div>
      <div>
        <label className="rotulo" htmlFor={`obs-${k}`}>Observações</label>
        <textarea className="campo min-h-16" id={`obs-${k}`} name="observacoes" defaultValue={p?.observacoes ?? ""} />
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="pago" defaultChecked={!!p?.pago_em} /> Já foi pago</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="enviar_lembrete" defaultChecked={p ? p.enviar_lembrete : true} /> Enviar lembrete por e-mail no vencimento</label>
      </div>
    </FormAcao>
  );
}

type DadosTabela = {
  lista: PagamentoCliente[];
  hoje: string;
  nomeCliente: Map<string, string>;
  comEmail: Set<string>;
  clientes: { id: string; nome: string }[];
  dataPadrao: string;
};

function Tabela({ lista, hoje, nomeCliente, comEmail, clientes, dataPadrao }: DadosTabela) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-linha bg-white">
      <table className="w-full text-sm">
        <thead className="border-b border-linha text-left text-xs tracking-wide text-cinza uppercase">
          <tr>
            <th className="px-4 py-2">Vencimento</th>
            <th className="px-4 py-2">Cliente</th>
            <th className="px-4 py-2">Descrição</th>
            <th className="px-4 py-2 text-right">Valor</th>
            <th className="px-4 py-2">Situação</th>
            <th className="px-4 py-2">Lembrete</th>
            <th className="px-4 py-2" />
          </tr>
        </thead>
        <tbody className="divide-y divide-linha">
          {lista.map((p) => {
            const s = situacao(p, hoje);
            return (
              <tr key={p.id}>
                <td className="px-4 py-2 whitespace-nowrap">{formatarData(p.vencimento)}</td>
                <td className="px-4 py-2">
                  {p.cliente_id ? (
                    <>
                      <Link className="font-bold hover:underline" href={`/clientes/${p.cliente_id}`}>{nomeCliente.get(p.cliente_id) ?? "Cliente"}</Link>
                      {!comEmail.has(p.cliente_id) && <p className="text-xs text-vermelho">Sem e-mail cadastrado</p>}
                    </>
                  ) : (
                    <>
                      <span className="font-bold">{p.cliente_nome ?? "Cliente"}</span>
                      <p className="text-xs text-cinza">Cliente excluído</p>
                    </>
                  )}
                </td>
                <td className="px-4 py-2">
                  {p.descricao}
                  <span className="selo ml-2 bg-marfim text-cinza">{p.tipo === "mensalidade" ? "mensal" : "avulso"}</span>
                  {(p.forma_pagamento || p.observacoes) && (
                    <p className="text-xs text-cinza">{[p.forma_pagamento ? FORMAS_PAGAMENTO[p.forma_pagamento] : null, p.observacoes].filter(Boolean).join(" · ")}</p>
                  )}
                </td>
                <td className="px-4 py-2 text-right font-bold whitespace-nowrap">{formatarMoeda(Number(p.valor))}</td>
                <td className="px-4 py-2 whitespace-nowrap">
                  <span className={`selo ${SITUACAO[s].classe}`}>{SITUACAO[s].nome}</span>
                  {p.pago_em && <p className="text-xs text-cinza">em {formatarData(p.pago_em)}</p>}
                </td>
                <td className="px-4 py-2 text-xs text-cinza">
                  {p.lembrete_enviado_em
                    ? `Enviado ${formatarData(p.lembrete_enviado_em, true)}`
                    : p.pago_em ? "—" : p.enviar_lembrete ? (p.vencimento >= hoje ? "Automático no vencimento" : "Não enviado") : "Desligado"}
                  {!p.pago_em && <div className="mt-1"><BotaoLembrete id={p.id} enviado={!!p.lembrete_enviado_em} /></div>}
                </td>
                <td className="px-4 py-2 whitespace-nowrap">
                  <span className="flex flex-col items-start gap-1">
                    <BotaoRecebido id={p.id} pago={!!p.pago_em} />
                    {p.cliente_id && (
                      <Dialogo botao="Editar" titulo="Editar pagamento" classeBotao="text-sm text-cinza underline">
                        <FormPagamento p={p} clientes={clientes} dataPadrao={dataPadrao} />
                      </Dialogo>
                    )}
                    <BotaoExcluirPagamento id={p.id} descricao={p.descricao} />
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default async function Pagamentos({ searchParams }: PageProps<"/pagamentos">) {
  await exigirAdmin();
  const sp = await searchParams;
  const mes = lerMes(sp.mes);
  const { inicio, fim } = limitesMes(mes);
  const hoje = hojeIsoData();
  const url = (m: string) => `/pagamentos?mes=${m}`;

  const supabase = await createClient();
  const [{ data: dm }, { data: da }, { data: dc }, { data: contatos }, { data: logins }] = await Promise.all([
    supabase.from("pagamentos_clientes").select("*").gte("vencimento", inicio).lte("vencimento", fim).order("vencimento").order("created_at"),
    supabase.from("pagamentos_clientes").select("*").lt("vencimento", inicio).lt("vencimento", hoje).is("pago_em", null).order("vencimento"),
    supabase.from("clientes").select("id, nome, status").order("nome"),
    supabase.from("contatos").select("cliente_id, email").not("email", "is", null),
    supabase.from("profiles").select("cliente_id, email").eq("perfil", "cliente").not("cliente_id", "is", null),
  ]);
  const doMes = (dm ?? []) as PagamentoCliente[];
  const atrasadosAntes = (da ?? []) as PagamentoCliente[];
  const todosClientes = (dc ?? []) as { id: string; nome: string; status: string }[];
  const nomeCliente = new Map(todosClientes.map((c) => [c.id, c.nome]));
  const clientesForm = todosClientes.filter((c) => c.status !== "encerrado");
  const comEmail = new Set([...(contatos ?? []), ...(logins ?? [])].filter((c) => String(c.email ?? "").includes("@")).map((c) => c.cliente_id as string));

  const soma = (l: PagamentoCliente[]) => l.reduce((s, p) => s + Number(p.valor), 0);
  const recebido = soma(doMes.filter((p) => p.pago_em));
  const aReceber = soma(doMes.filter((p) => !p.pago_em));
  const emAtraso = soma([...atrasadosAntes, ...doMes.filter((p) => situacao(p, hoje) === "atrasado")]);
  const dataPadrao = hoje.startsWith(mes) ? hoje : inicio;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Pagamentos dos clientes</h1>
          <p className="text-sm text-cinza">Mensalidades e avulsos. No dia do vencimento o cliente recebe um lembrete por e-mail às 8h. Só o administrador vê esta área.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link className="btn-secundario" href={url(deslocarMes(mes, -1))} aria-label="Mês anterior">←</Link>
          <span className="min-w-40 text-center font-extrabold capitalize">{nomeMes(mes)}</span>
          <Link className="btn-secundario" href={url(deslocarMes(mes, 1))} aria-label="Próximo mês">→</Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Dialogo botao="+ Novo pagamento" titulo="Novo pagamento de cliente">
          <FormPagamento clientes={clientesForm} dataPadrao={dataPadrao} />
        </Dialogo>
        <BotaoGerarMensalidades mes={mes} />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Numero rotulo="Total previsto no mês" valor={formatarMoeda(recebido + aReceber)} destaque />
        <Numero rotulo="Recebido no mês" valor={formatarMoeda(recebido)} cor="text-verde" />
        <Numero rotulo="Ainda a receber no mês" valor={formatarMoeda(aReceber)} />
        <Numero rotulo="Em atraso (todos os meses)" valor={formatarMoeda(emAtraso)} cor={emAtraso > 0 ? "text-vermelho" : ""} />
      </div>

      {atrasadosAntes.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-extrabold tracking-wide text-vermelho uppercase">Atrasados de meses anteriores ({atrasadosAntes.length})</h2>
          <Tabela lista={atrasadosAntes} hoje={hoje} nomeCliente={nomeCliente} comEmail={comEmail} clientes={clientesForm} dataPadrao={dataPadrao} />
        </section>
      )}

      <section>
        <h2 className="mb-2 text-sm font-extrabold tracking-wide text-cinza uppercase">Vencimentos de {nomeMes(mes)} ({doMes.length})</h2>
        {doMes.length === 0 ? (
          <p className="text-sm text-cinza">
            Nenhum pagamento com vencimento em {nomeMes(mes)}. As mensalidades dos contratos ativos são criadas sozinhas todo começo de mês,
            ou use “Gerar mensalidades dos contratos”. Para trabalhos avulsos, use “+ Novo pagamento”.
          </p>
        ) : (
          <Tabela lista={doMes} hoje={hoje} nomeCliente={nomeCliente} comEmail={comEmail} clientes={clientesForm} dataPadrao={dataPadrao} />
        )}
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
