import type { Metadata } from "next";
import Link from "next/link";
import { exigirAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ETAPAS, FORMATOS, NOME_ETAPA, STATUS_POST, STATUS_SOLICITACAO, diasAPartirDeAgoraIso, formatarData, formatarMoeda, hojeIsoData, limitesMes, nomeMes } from "@/lib/rotulos";
import type { EtapaFunil, FormatoPost, StatusPost, StatusSolicitacao } from "@/lib/tipos";

export const metadata: Metadata = { title: "Painel" };

export default async function Painel({ searchParams }: PageProps<"/painel">) {
  await exigirAdmin();
  const { lista } = await searchParams;
  const aberta = typeof lista === "string" && (lista === "solicitacoes" || lista === "avulsos" || Object.hasOwn(STATUS_POST, lista)) ? lista : null;
  const supabase = await createClient();
  const hoje = hojeIsoData();
  const mes = hoje.slice(0, 7);
  const { inicio, fim } = limitesMes(mes);
  const em30 = diasAPartirDeAgoraIso(30).slice(0, 10);

  const [contratos, leads, aguardando, postsMes, solicitacoes, renovacoes, ganhos, avulsos] = await Promise.all([
    supabase.from("contratos").select("valor_mensal, cliente_id").eq("ativo", true).eq("tipo", "mensal"),
    supabase.from("leads").select("etapa, valor_estimado").not("etapa", "in", "(fechado,perdido)"),
    supabase
      .from("posts")
      .select("id, titulo, cliente_id, prazo_aprovacao, created_at, cliente:clientes!posts_cliente_id_fkey(nome)")
      .eq("status", "aguardando_aprovacao")
      .order("prazo_aprovacao", { ascending: true, nullsFirst: false }),
    supabase.from("posts").select("status").gte("data_publicacao", inicio).lte("data_publicacao", fim),
    supabase.from("solicitacoes").select("id", { count: "exact", head: true }).neq("status", "concluida"),
    supabase
      .from("contratos")
      .select("renovacao, pacote, valor_mensal, cliente_id, cliente:clientes!contratos_cliente_id_fkey(nome)")
      .eq("ativo", true)
      .eq("tipo", "mensal")
      .gte("renovacao", hoje)
      .lte("renovacao", em30)
      .order("renovacao"),
    supabase.from("leads").select("etapa, valor_estimado").in("etapa", ["fechado", "perdido"]).gte("updated_at", `${inicio}T00:00:00-03:00`),
    avulsosDoMes(inicio, fim),
  ]);

  const ativos = contratos.data ?? [];
  const faturamento = ativos.reduce((s, c) => s + Number(c.valor_mensal ?? 0), 0);
  const clientesComContrato = new Set(ativos.map((c) => c.cliente_id)).size;
  const ticket = clientesComContrato ? faturamento / clientesComContrato : 0;
  const avulsoMes = avulsos.reduce((s, a) => s + a.valor, 0);
  const clientesAvulsos = new Set(avulsos.map((a) => a.cliente_id)).size;

  const porEtapa = ETAPAS.filter((e) => e.id !== "fechado" && e.id !== "perdido").map((e) => {
    const lista = (leads.data ?? []).filter((l) => l.etapa === e.id);
    return { etapa: e.id as EtapaFunil, qtd: lista.length, valor: lista.reduce((s, l) => s + Number(l.valor_estimado ?? 0), 0) };
  });
  const maxQtd = Math.max(1, ...porEtapa.map((e) => e.qtd));
  const pipeline = porEtapa.reduce((s, e) => s + e.valor, 0);

  const fechadosMes = (ganhos.data ?? []).filter((l) => l.etapa === "fechado");
  const perdidosMes = (ganhos.data ?? []).filter((l) => l.etapa === "perdido");

  const statusMes = Object.keys(STATUS_POST).map((s) => ({ s: s as StatusPost, qtd: (postsMes.data ?? []).filter((p) => p.status === s).length }));
  const totalMes = statusMes.reduce((a, b) => a + b.qtd, 0);

  type Aguardando = { id: string; titulo: string; cliente_id: string; prazo_aprovacao: string | null; created_at: string; cliente: { nome: string } | null };
  const parados = (aguardando.data ?? []) as unknown as Aguardando[];
  type Renov = { renovacao: string; pacote: string; valor_mensal: number; cliente_id: string; cliente: { nome: string } | null };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold">Painel</h1>
        <p className="text-cinza capitalize">{nomeMes(mes)}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Numero rotulo="Faturamento mensal (clientes mensais)" valor={formatarMoeda(faturamento)} destaque />
        <Numero rotulo="Clientes mensais (contrato ativo)" valor={String(clientesComContrato)} />
        <Numero rotulo="Ticket médio por cliente mensal" valor={formatarMoeda(ticket)} />
        <Numero rotulo="Avulsos neste mês (valor único)" valor={formatarMoeda(avulsoMes)} destaque href={aberta === "avulsos" ? "/painel" : "/painel?lista=avulsos#lista"} />
        <Numero rotulo="Clientes avulsos neste mês" valor={String(clientesAvulsos)} href={aberta === "avulsos" ? "/painel" : "/painel?lista=avulsos#lista"} />
        <Numero rotulo="Em negociação no funil (por mês)" valor={formatarMoeda(pipeline)} />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="cartao">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-extrabold">Funil de vendas</h2>
            <Link className="text-sm text-cinza underline" href="/funil">Abrir funil</Link>
          </div>
          <ul className="space-y-2">
            {porEtapa.map((e) => (
              <li key={e.etapa} className="grid grid-cols-[130px_1fr_auto] items-center gap-3 text-sm">
                <span>{NOME_ETAPA[e.etapa]}</span>
                <span className="h-5 rounded-full bg-marfim">
                  <span className="block h-5 rounded-full bg-vermelho" style={{ width: `${(e.qtd / maxQtd) * 100}%`, minWidth: e.qtd ? "1.25rem" : 0 }} />
                </span>
                <span className="w-24 text-right font-bold">{e.qtd} <span className="font-normal text-cinza">· {formatarMoeda(e.valor).replace(",00", "")}</span></span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-cinza">
            Neste mês: <span className="font-bold text-verde">{fechadosMes.length} fechado(s)</span> ({formatarMoeda(fechadosMes.reduce((s, l) => s + Number(l.valor_estimado ?? 0), 0))}/mês) e {perdidosMes.length} perdido(s).
          </p>
        </section>

        <section className="cartao">
          <h2 className="mb-3 font-extrabold">Conteúdo do mês</h2>
          {totalMes === 0 ? (
            <p className="text-sm text-cinza">Nenhum post agendado para este mês.</p>
          ) : (
            <>
              <div className="flex h-6 overflow-hidden rounded-full">
                {statusMes.filter((x) => x.qtd).map((x) => (
                  <span key={x.s} className={STATUS_POST[x.s].classe} style={{ width: `${(x.qtd / totalMes) * 100}%` }} title={`${STATUS_POST[x.s].nome}: ${x.qtd}`} />
                ))}
              </div>
              <ul className="mt-3 grid grid-cols-2 gap-1 text-sm">
                {statusMes.map((x) => (
                  <li key={x.s}>
                    <Link
                      href={aberta === x.s ? "/painel" : `/painel?lista=${x.s}#lista`}
                      scroll={false}
                      className={`-mx-1 flex items-center gap-2 rounded-lg px-1 py-0.5 hover:bg-marfim ${aberta === x.s ? "bg-marfim font-bold" : ""}`}
                    >
                      <span className={`inline-block h-3 w-3 rounded-full ${STATUS_POST[x.s].classe}`} />
                      {STATUS_POST[x.s].nome}: <span className="font-bold underline decoration-linha underline-offset-2">{x.qtd}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          <Link
            href={aberta === "solicitacoes" ? "/painel" : "/painel?lista=solicitacoes#lista"}
            scroll={false}
            className={`-mx-1 mt-4 inline-block rounded-lg px-1 py-0.5 text-sm text-cinza hover:bg-marfim ${aberta === "solicitacoes" ? "bg-marfim" : ""}`}
          >
            Solicitações em aberto: <span className="font-bold text-preto underline decoration-linha underline-offset-2">{solicitacoes.count ?? 0}</span>
          </Link>
          <p className="mt-2 text-xs text-cinza">Clique em um número para ver a lista de todos os clientes.</p>
        </section>
      </div>

      {aberta && <ListaDetalhe tipo={aberta} inicio={inicio} fim={fim} />}

      <section>
        <h2 className="mb-2 text-sm font-extrabold tracking-wide text-cinza uppercase">Artes esperando o cliente ({parados.length})</h2>
        {parados.length === 0 ? (
          <p className="text-sm text-cinza">Nenhuma arte parada.</p>
        ) : (
          <ul className="divide-y divide-linha rounded-2xl border border-linha bg-white">
            {parados.map((p) => {
              const vencido = p.prazo_aprovacao && p.prazo_aprovacao < hoje;
              const dias = Math.floor((Date.parse(hoje) - Date.parse(p.created_at.slice(0, 10))) / 864e5);
              return (
                <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div>
                    <Link className="font-bold hover:underline" href={`/clientes/${p.cliente_id}/posts/${p.id}`}>{p.titulo}</Link>
                    <p className="text-cinza">{p.cliente?.nome}</p>
                  </div>
                  <span className={vencido ? "font-bold text-vermelho" : "text-cinza"}>
                    {p.prazo_aprovacao ? `prazo ${formatarData(p.prazo_aprovacao)}` : `post criado há ${dias} dia(s)`}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-extrabold tracking-wide text-cinza uppercase">Renovações nos próximos 30 dias</h2>
        {(renovacoes.data ?? []).length === 0 ? (
          <p className="text-sm text-cinza">Nenhum contrato vence nos próximos 30 dias.</p>
        ) : (
          <ul className="divide-y divide-linha rounded-2xl border border-linha bg-white">
            {((renovacoes.data ?? []) as unknown as Renov[]).map((r) => (
              <li key={`${r.cliente_id}-${r.renovacao}`} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <Link className="font-bold hover:underline" href={`/clientes/${r.cliente_id}?aba=contrato`}>{r.cliente?.nome}</Link>
                <span className="text-cinza">{r.pacote} · {formatarMoeda(Number(r.valor_mensal))} · {formatarData(r.renovacao)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Numero({ rotulo, valor, destaque, href }: { rotulo: string; valor: string; destaque?: boolean; href?: string }) {
  const conteudo = (
    <>
      <p className={`text-2xl font-extrabold ${destaque ? "text-vermelho" : ""}`}>{valor}</p>
      <p className="text-xs text-cinza">{rotulo}</p>
    </>
  );
  const classe = `cartao block p-4 ${destaque ? "border-vermelho" : ""}`;
  return href ? <Link href={href} className={`${classe} hover:bg-marfim/50`}>{conteudo}</Link> : <div className={classe}>{conteudo}</div>;
}

type AvulsoMes = { id: string; cliente_id: string; cliente: string; descricao: string; valor: number; data: string; pago: boolean; origem: "pagamento" | "contrato" };

/**
 * Avulsos do mês. A fonte é a cobrança avulsa em Pagamentos (cada contrato avulso gera uma).
 * Contratos avulsos antigos, ainda ativos e sem cobrança, entram também, uma vez só.
 * Contratos avulsos encerrados sem cobrança não contam.
 */
async function avulsosDoMes(inicio: string, fim: string): Promise<AvulsoMes[]> {
  const supabase = await createClient();
  const [pagamentos, contratos] = await Promise.all([
    supabase
      .from("pagamentos_clientes")
      .select("id, cliente_id, contrato_id, descricao, valor, vencimento, pago_em, cliente:clientes!pagamentos_clientes_cliente_id_fkey(nome)")
      .eq("tipo", "avulso")
      .gte("vencimento", inicio)
      .lte("vencimento", fim)
      .order("vencimento"),
    supabase
      .from("contratos")
      .select("id, cliente_id, pacote, valor_mensal, inicio, cliente:clientes!contratos_cliente_id_fkey(nome)")
      .eq("tipo", "avulso")
      .eq("ativo", true)
      .gte("inicio", inicio)
      .lte("inicio", fim),
  ]);
  type Pag = { id: string; cliente_id: string; contrato_id: string | null; descricao: string; valor: number; vencimento: string; pago_em: string | null; cliente: { nome: string } | null };
  type Ct = { id: string; cliente_id: string; pacote: string; valor_mensal: number; inicio: string; cliente: { nome: string } | null };
  const pags = (pagamentos.data ?? []) as unknown as Pag[];
  const comCobranca = new Set(pags.map((p) => p.contrato_id).filter(Boolean));
  return [
    ...pags.map((p): AvulsoMes => ({ id: p.id, cliente_id: p.cliente_id, cliente: p.cliente?.nome ?? "", descricao: p.descricao, valor: Number(p.valor), data: p.vencimento, pago: !!p.pago_em, origem: "pagamento" })),
    ...((contratos.data ?? []) as unknown as Ct[])
      .filter((c) => !comCobranca.has(c.id) && Number(c.valor_mensal) > 0)
      .map((c): AvulsoMes => ({ id: c.id, cliente_id: c.cliente_id, cliente: c.cliente?.nome ?? "", descricao: c.pacote, valor: Number(c.valor_mensal), data: c.inicio, pago: false, origem: "contrato" })),
  ];
}

type PostLista = { id: string; titulo: string; cliente_id: string; data_publicacao: string; formato: string; cliente: { nome: string } | null };
type SolicitacaoLista = { id: string; titulo: string; cliente_id: string; status: StatusSolicitacao; created_at: string; cliente: { nome: string } | null };

/** Lista de todos os clientes para o número clicado em "Conteúdo do mês". */
async function ListaDetalhe({ tipo, inicio, fim }: { tipo: string; inicio: string; fim: string }) {
  const supabase = await createClient();
  const solicitacoes = tipo === "solicitacoes";
  const titulo = solicitacoes ? "Solicitações em aberto" : tipo === "avulsos" ? "Avulsos neste mês" : `${STATUS_POST[tipo as StatusPost].nome} neste mês`;
  let itens: { id: string; href: string; titulo: string; cliente: string; detalhe: string }[] = [];

  if (tipo === "avulsos") {
    itens = (await avulsosDoMes(inicio, fim)).map((a) => ({
      id: a.id,
      href: a.origem === "contrato" ? `/clientes/${a.cliente_id}?aba=contrato` : "/pagamentos",
      titulo: `${a.descricao} · ${formatarMoeda(a.valor)}`,
      cliente: a.cliente,
      detalhe: `${a.origem === "contrato" ? "Contrato avulso sem cobrança" : a.pago ? "Pago" : "Cobrança em aberto"} · ${formatarData(a.data)}`,
    }));
  } else if (solicitacoes) {
    const { data } = await supabase
      .from("solicitacoes")
      .select("id, titulo, cliente_id, status, created_at, cliente:clientes!solicitacoes_cliente_id_fkey(nome)")
      .neq("status", "concluida")
      .order("created_at", { ascending: true });
    itens = ((data ?? []) as unknown as SolicitacaoLista[]).map((s) => ({
      id: s.id,
      href: `/clientes/${s.cliente_id}?aba=solicitacoes`,
      titulo: s.titulo,
      cliente: s.cliente?.nome ?? "",
      detalhe: `${STATUS_SOLICITACAO[s.status]} · aberta em ${formatarData(s.created_at)}`,
    }));
  } else {
    const { data } = await supabase
      .from("posts")
      .select("id, titulo, cliente_id, data_publicacao, formato, cliente:clientes!posts_cliente_id_fkey(nome)")
      .eq("status", tipo)
      .gte("data_publicacao", inicio)
      .lte("data_publicacao", fim)
      .order("data_publicacao");
    itens = ((data ?? []) as unknown as PostLista[]).map((p) => ({
      id: p.id,
      href: `/clientes/${p.cliente_id}/posts/${p.id}`,
      titulo: p.titulo,
      cliente: p.cliente?.nome ?? "",
      detalhe: `${FORMATOS[p.formato as FormatoPost] ?? p.formato} · publicação ${formatarData(p.data_publicacao)}`,
    }));
  }

  return (
    <section id="lista" className="scroll-mt-4">
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="text-sm font-extrabold tracking-wide text-cinza uppercase">{titulo} ({itens.length})</h2>
        <Link className="text-sm text-cinza underline" href="/painel" scroll={false}>Fechar lista</Link>
      </div>
      {itens.length === 0 ? (
        <p className="text-sm text-cinza">Nada por aqui.</p>
      ) : (
        <ul className="divide-y divide-linha rounded-2xl border border-linha bg-white">
          {itens.map((i) => (
            <li key={i.id}>
              <Link href={i.href} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-marfim/50">
                <div>
                  <p className="font-bold">{i.titulo}</p>
                  <p className="text-cinza">{i.cliente}</p>
                </div>
                <span className="text-cinza">{i.detalhe}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
