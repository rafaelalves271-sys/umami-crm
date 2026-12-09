import type { Metadata } from "next";
import Link from "next/link";
import { exigirAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ETAPAS, NOME_ETAPA, STATUS_POST, diasAPartirDeAgoraIso, formatarData, formatarMoeda, hojeIsoData, limitesMes, nomeMes } from "@/lib/rotulos";
import type { EtapaFunil, StatusPost } from "@/lib/tipos";

export const metadata: Metadata = { title: "Painel" };

export default async function Painel() {
  await exigirAdmin();
  const supabase = await createClient();
  const hoje = hojeIsoData();
  const mes = hoje.slice(0, 7);
  const { inicio, fim } = limitesMes(mes);
  const em30 = diasAPartirDeAgoraIso(30).slice(0, 10);

  const [contratos, leads, aguardando, postsMes, solicitacoes, renovacoes, ganhos] = await Promise.all([
    supabase.from("contratos").select("valor_mensal, cliente_id").eq("ativo", true),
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
      .gte("renovacao", hoje)
      .lte("renovacao", em30)
      .order("renovacao"),
    supabase.from("leads").select("etapa, valor_estimado").in("etapa", ["fechado", "perdido"]).gte("updated_at", `${inicio}T00:00:00-03:00`),
  ]);

  const ativos = contratos.data ?? [];
  const faturamento = ativos.reduce((s, c) => s + Number(c.valor_mensal ?? 0), 0);
  const clientesComContrato = new Set(ativos.map((c) => c.cliente_id)).size;
  const ticket = clientesComContrato ? faturamento / clientesComContrato : 0;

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

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Numero rotulo="Faturamento mensal (contratos ativos)" valor={formatarMoeda(faturamento)} destaque />
        <Numero rotulo="Clientes com contrato ativo" valor={String(clientesComContrato)} />
        <Numero rotulo="Ticket médio por cliente" valor={formatarMoeda(ticket)} />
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
                  <li key={x.s} className="flex items-center gap-2">
                    <span className={`inline-block h-3 w-3 rounded-full ${STATUS_POST[x.s].classe}`} />
                    {STATUS_POST[x.s].nome}: <span className="font-bold">{x.qtd}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="mt-4 text-sm text-cinza">Solicitações em aberto: <span className="font-bold text-preto">{solicitacoes.count ?? 0}</span></p>
        </section>
      </div>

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

function Numero({ rotulo, valor, destaque }: { rotulo: string; valor: string; destaque?: boolean }) {
  return (
    <div className={`cartao p-4 ${destaque ? "border-vermelho" : ""}`}>
      <p className={`text-2xl font-extrabold ${destaque ? "text-vermelho" : ""}`}>{valor}</p>
      <p className="text-xs text-cinza">{rotulo}</p>
    </div>
  );
}
