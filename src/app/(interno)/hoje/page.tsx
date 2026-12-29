import type { Metadata } from "next";
import Link from "next/link";
import { exigirEquipe } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { listarEquipe } from "@/lib/dados";
import { diasAPartirDeAgoraIso, ETAPAS_PRODUCAO, fimDeHojeIso, hojeIsoData, hojePorExtenso, formatarData, STATUS_SOLICITACAO, TIPOS_ATIVIDADE } from "@/lib/rotulos";
import type { EtapaProducao, StatusSolicitacao, TipoAtividade } from "@/lib/tipos";
import { BotaoConcluir } from "./BotaoConcluir";
import { CheckTarefa } from "./CheckTarefa";

export const metadata: Metadata = { title: "Hoje" };

type Item = {
  id: string;
  tipo: TipoAtividade;
  descricao: string;
  data_prevista: string;
  responsavel_id: string | null;
  lead: { id: string; restaurante: string } | null;
  cliente: { id: string; nome: string } | null;
};

export default async function Hoje({ searchParams }: PageProps<"/hoje">) {
  const usuario = await exigirEquipe();
  const { pessoa } = await searchParams;
  const filtro = typeof pessoa === "string" ? pessoa : usuario.id;
  const supabase = await createClient();

  const semana = diasAPartirDeAgoraIso(7);
  let q = supabase
    .from("atividades")
    .select("id, tipo, descricao, data_prevista, responsavel_id, lead:leads!atividades_lead_id_fkey(id, restaurante), cliente:clientes!atividades_cliente_id_fkey(id, nome)")
    .is("concluida_em", null)
    .not("data_prevista", "is", null)
    .lte("data_prevista", semana)
    .order("data_prevista");
  if (filtro !== "todos") q = q.eq("responsavel_id", filtro);
  // Todas as consultas em paralelo
  let qTarefas = supabase
    .from("tarefas")
    .select("id, etapa, prazo, responsavel_id, post:posts!tarefas_post_id_fkey(id, titulo, cliente_id, cliente:clientes!posts_cliente_id_fkey(nome))")
    .is("concluida_em", null)
    .order("prazo", { ascending: true, nullsFirst: false })
    .limit(50);
  if (filtro !== "todos") qTarefas = qTarefas.eq("responsavel_id", filtro);

  // Tarefas do dia (tela Tarefas): só a contagem das abertas até hoje
  let qTarefasDia = supabase.from("tarefas_dia").select("id", { count: "exact", head: true }).is("concluida_em", null).lte("data", hojeIsoData());
  if (filtro !== "todos") qTarefasDia = qTarefasDia.eq("responsavel_id", filtro);

  const [{ data }, { data: solicitacoesData }, { count: aprovacoes }, equipe, { data: vencidas }, { data: tarefasData }, { count: tarefasDia }] = await Promise.all([
    q,
    supabase
      .from("solicitacoes")
      .select("id, titulo, cliente_id, status, created_at, cliente:clientes!solicitacoes_cliente_id_fkey(nome)")
      .neq("status", "concluida")
      .order("created_at"),
    supabase.from("posts").select("id", { count: "exact", head: true }).eq("status", "aguardando_aprovacao"),
    listarEquipe(),
    supabase
      .from("posts")
      .select("id, titulo, prazo_aprovacao, cliente_id, cliente:clientes!posts_cliente_id_fkey(nome)")
      .eq("status", "aguardando_aprovacao")
      .lt("prazo_aprovacao", hojeIsoData())
      .order("prazo_aprovacao"),
    qTarefas,
    qTarefasDia,
  ]);
  type LinhaTarefa = { id: string; etapa: EtapaProducao; prazo: string | null; responsavel_id: string | null; post: { id: string; titulo: string; cliente_id: string; cliente: { nome: string } | null } | null };
  const tarefas = (tarefasData ?? []) as unknown as LinhaTarefa[];
  type LinhaSolicitacao = { id: string; titulo: string; cliente_id: string; status: StatusSolicitacao; created_at: string; cliente: { nome: string } | null };
  const solicitacoes = (solicitacoesData ?? []) as unknown as LinhaSolicitacao[];
  const hojeData = hojeIsoData();
  const itens = (data ?? []) as unknown as Item[];

  const agora = diasAPartirDeAgoraIso(0);
  const fimHoje = fimDeHojeIso();
  const atrasados = itens.filter((i) => i.data_prevista < agora && i.data_prevista.slice(0, 10) < fimHoje.slice(0, 10));
  const hoje = itens.filter((i) => !atrasados.includes(i) && i.data_prevista <= fimHoje);
  const proximos = itens.filter((i) => i.data_prevista > fimHoje);

  const nomes = Object.fromEntries(equipe.map((e) => [e.id, e.nome]));

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Hoje</h1>
          <p className="text-cinza">{hojePorExtenso()}</p>
        </div>
        <nav className="flex flex-wrap gap-2 text-sm">
          {[{ id: usuario.id, nome: "Meus" }, ...equipe.filter((e) => e.id !== usuario.id), { id: "todos", nome: "Todos" }].map((p) => (
            <Link key={p.id} href={`/hoje?pessoa=${p.id}`} className={`selo border ${filtro === p.id ? "border-preto bg-preto text-marfim" : "border-linha bg-white"}`}>
              {p.nome}
            </Link>
          ))}
        </nav>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Resumo numero={atrasados.length} rotulo="Atrasados" destaque={atrasados.length > 0} />
        <Resumo numero={hoje.length} rotulo="Para hoje" />
        <Resumo numero={aprovacoes ?? 0} rotulo="Artes aguardando cliente" />
        <Resumo numero={solicitacoes.length} rotulo="Solicitações abertas" href={solicitacoes.length > 0 ? "#solicitacoes" : undefined} />
      </div>

      {!!tarefasDia && (
        <Link href={`/tarefas?pessoa=${filtro}`} className="cartao mb-6 flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-marfim-escuro">
          <span className="font-bold">{tarefasDia === 1 ? "1 tarefa do dia em aberto" : `${tarefasDia} tarefas do dia em aberto`}</span>
          <span className="text-vermelho underline">Ver tarefas</span>
        </Link>
      )}

      {(vencidas ?? []).length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 text-sm font-extrabold tracking-wide text-vermelho uppercase">Aprovações com prazo vencido</h2>
          <ul className="divide-y divide-linha overflow-hidden rounded-2xl border border-vermelho/40 bg-white">
            {((vencidas ?? []) as unknown as { id: string; titulo: string; prazo_aprovacao: string; cliente_id: string; cliente: { nome: string } | null }[]).map((p) => (
              <li key={p.id} className="px-4 py-3">
                <Link className="font-bold hover:underline" href={`/clientes/${p.cliente_id}/posts/${p.id}`}>{p.titulo}</Link>
                <p className="text-sm text-cinza">{p.cliente?.nome} · prazo era {formatarData(p.prazo_aprovacao)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {solicitacoes.length > 0 && (
        <section id="solicitacoes" className="mb-6 scroll-mt-4">
          <h2 className="mb-2 text-sm font-extrabold tracking-wide text-cinza uppercase">Solicitações abertas</h2>
          <ul className="divide-y divide-linha overflow-hidden rounded-2xl border border-linha bg-white">
            {solicitacoes.map((s) => (
              <li key={s.id}>
                <Link href={`/clientes/${s.cliente_id}?aba=solicitacoes`} className="block px-4 py-3 hover:bg-marfim/50">
                  <p className="font-bold">{s.titulo}</p>
                  <p className="text-sm text-cinza">{s.cliente?.nome} · {STATUS_SOLICITACAO[s.status]} · aberta em {formatarData(s.created_at)}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mb-6">
        <h2 className="mb-2 text-sm font-extrabold tracking-wide text-cinza uppercase">Tarefas de produção</h2>
        {tarefas.length === 0 ? (
          <p className="text-sm text-cinza">Nenhuma tarefa aberta.</p>
        ) : (
          <ul className="divide-y divide-linha overflow-hidden rounded-2xl border border-linha bg-white">
            {tarefas.map((t) => (
              <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                <CheckTarefa id={t.id} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    {ETAPAS_PRODUCAO[t.etapa]}: {t.post ? <Link className="hover:underline" href={`/clientes/${t.post.cliente_id}/posts/${t.post.id}`}>{t.post.titulo}</Link> : "—"}
                  </p>
                  <p className="text-sm text-cinza">
                    {t.post?.cliente?.nome}
                    {t.prazo && <span className={t.prazo < hojeData ? "font-bold text-vermelho" : ""}> · prazo {formatarData(t.prazo)}</span>}
                    {t.responsavel_id && nomes[t.responsavel_id] ? ` · ${nomes[t.responsavel_id]}` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Lista titulo="Atrasados" itens={atrasados} nomes={nomes} vazio="Nada atrasado." alerta />
      <Lista titulo="Hoje" itens={hoje} nomes={nomes} vazio="Nenhum follow-up para hoje." />
      <Lista titulo="Próximos 7 dias" itens={proximos} nomes={nomes} vazio="Nada agendado para a semana." />
    </div>
  );
}

function Resumo({ numero, rotulo, destaque, href }: { numero: number; rotulo: string; destaque?: boolean; href?: string }) {
  const conteudo = (
    <>
      <p className={`text-3xl font-extrabold ${destaque ? "text-vermelho" : ""}`}>{numero}</p>
      <p className="text-sm text-cinza">{rotulo}</p>
    </>
  );
  const classe = `cartao block p-4 ${destaque ? "border-vermelho" : ""}`;
  return href ? <a href={href} className={`${classe} hover:bg-marfim-escuro`}>{conteudo}</a> : <div className={classe}>{conteudo}</div>;
}

function Lista({ titulo, itens, nomes, vazio, alerta }: { titulo: string; itens: Item[]; nomes: Record<string, string>; vazio: string; alerta?: boolean }) {
  return (
    <section className="mb-6">
      <h2 className={`mb-2 text-sm font-extrabold tracking-wide uppercase ${alerta && itens.length ? "text-vermelho" : "text-cinza"}`}>{titulo}</h2>
      {itens.length === 0 ? (
        <p className="text-sm text-cinza">{vazio}</p>
      ) : (
        <ul className="divide-y divide-linha overflow-hidden rounded-2xl border border-linha bg-white">
          {itens.map((i) => {
            const alvo = i.cliente
              ? { href: `/clientes/${i.cliente.id}?aba=historico`, nome: i.cliente.nome }
              : i.lead
                ? { href: `/funil?lead=${i.lead.id}`, nome: i.lead.restaurante }
                : null;
            return (
              <li key={i.id} className="flex items-center gap-3 px-4 py-3">
                <BotaoConcluir id={i.id} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{i.descricao}</p>
                  <p className="text-sm text-cinza">
                    {alvo && <Link className="underline" href={alvo.href}>{alvo.nome}</Link>}
                    {alvo && " · "}
                    {TIPOS_ATIVIDADE[i.tipo]} · {formatarData(i.data_prevista, true)}
                    {i.responsavel_id && nomes[i.responsavel_id] ? ` · ${nomes[i.responsavel_id]}` : ""}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
