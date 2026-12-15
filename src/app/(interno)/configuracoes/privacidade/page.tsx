import type { Metadata } from "next";
import Link from "next/link";
import { exigirAdmin } from "@/lib/auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { buscarTitular } from "@/lib/privacidade-servidor";
import { PRAZOS, diasDesde } from "@/lib/privacidade";
import { formatarData } from "@/lib/rotulos";

export const metadata: Metadata = { title: "Privacidade (LGPD)" };

const ACOES: Record<string, string> = {
  insert: "criou",
  update: "alterou",
  delete: "excluiu",
  exportacao: "exportou dados",
  login: "entrou no sistema",
  anonimizacao: "anonimizou",
  retencao: "rotina de retenção",
  link_renovado: "gerou novo link",
};

type LinhaAuditoria = {
  id: number;
  created_at: string;
  usuario_email: string | null;
  acao: string;
  tabela: string | null;
  registro_id: string | null;
  campos: string[] | null;
  detalhe: string | null;
};

/** Ferramentas da LGPD para o administrador: pedidos de titulares, busca por pessoa e log de auditoria. */
export default async function Privacidade({ searchParams }: PageProps<"/configuracoes/privacidade">) {
  await exigirAdmin();
  const { q, log } = await searchParams;
  const termo = typeof q === "string" ? q.trim().slice(0, 200) : "";
  const filtroLog = typeof log === "string" ? log.trim().slice(0, 100) : "";
  const supabase = await createClient();

  let consulta = supabase.from("auditoria").select("*").order("created_at", { ascending: false }).limit(100);
  if (/^[a-z_]+$/.test(filtroLog)) consulta = consulta.eq("tabela", filtroLog);
  else if (filtroLog) consulta = consulta.ilike("usuario_email", `%${filtroLog.replace(/[%_]/g, "")}%`);
  const [{ data: auditoria, error: erroAuditoria }, { data: pedidos }, achados] = await Promise.all([
    consulta,
    supabase.from("solicitacoes").select("id, cliente_id, titulo, created_at, status, cliente:clientes(nome)").ilike("titulo", "Privacidade%").neq("status", "concluida").order("created_at"),
    termo ? buscarTitular(createAdminClient(), termo) : Promise.resolve(null),
  ]);
  const linhas = (auditoria ?? []) as LinhaAuditoria[];
  type Pedido = { id: string; cliente_id: string; titulo: string; created_at: string; cliente: { nome: string } | null };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <Link href="/configuracoes" className="text-sm text-cinza underline">← Configurações</Link>
        <h1 className="mt-2 text-2xl font-extrabold">Privacidade (LGPD)</h1>
        <p className="text-sm text-cinza">
          Pedidos de titulares, busca de dados de uma pessoa e registro de quem mexeu em dados pessoais.{" "}
          <Link className="underline" href="/privacidade" target="_blank">Ver a Política de Privacidade</Link>
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-sm font-extrabold tracking-wide text-cinza uppercase">Pedidos em aberto</h2>
        {(pedidos ?? []).length === 0 ? (
          <p className="text-sm text-cinza">Nenhum pedido de privacidade em aberto.</p>
        ) : (
          <ul className="divide-y divide-linha rounded-2xl border border-linha bg-white">
            {((pedidos ?? []) as unknown as Pedido[]).map((p) => {
              const dias = diasDesde(p.created_at);
              return (
                <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <Link className="font-bold underline" href={`/clientes/${p.cliente_id}?aba=solicitacoes`}>{p.cliente?.nome ?? "Cliente"}: {p.titulo.replace(/^Privacidade \(LGPD\): /, "")}</Link>
                  <span className={dias > 10 ? "font-bold text-vermelho" : "text-cinza"}>aberto há {dias} dia(s)</span>
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-xs text-cinza">Responda em até 15 dias. Pedidos chegados por e-mail ou WhatsApp também podem ser registrados como solicitação do cliente, com o título começando por “Privacidade”.</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-extrabold tracking-wide text-cinza uppercase">Buscar dados de uma pessoa</h2>
        <form className="flex flex-wrap gap-2" method="get">
          <input className="campo max-w-sm flex-1" name="q" defaultValue={termo} placeholder="E-mail ou telefone" aria-label="E-mail ou telefone" />
          <button className="btn-primario">Buscar</button>
        </form>
        {termo && !achados && <p className="text-sm text-vermelho">Digite um e-mail completo ou um telefone com DDD.</p>}
        {achados && (
          <div className="cartao space-y-3 p-4 text-sm">
            {achados.contatos.length + achados.leads.length + achados.logins.length + achados.briefings.length === 0 ? (
              <p>Nada encontrado para “{termo}”.</p>
            ) : (
              <>
                {achados.contatos.map((c) => {
                  const cli = c.cliente as { id: string; nome: string } | null;
                  return (
                    <p key={`c${c.id}`}>Contato <b>{c.nome as string}</b> do cliente{" "}
                      <Link className="underline" href={`/clientes/${c.cliente_id}?aba=contatos`}>{cli?.nome ?? "—"}</Link></p>
                  );
                })}
                {achados.leads.map((l) => (
                  <p key={`l${l.id}`}>Lead <Link className="underline" href={`/funil?lead=${l.id}`}><b>{l.restaurante as string}</b></Link>
                    {l.contato_nome ? ` (${l.contato_nome})` : ""}{l.consentimento_marketing ? " · aceitou receber novidades" : ""}</p>
                ))}
                {achados.logins.map((p) => (
                  <p key={`p${p.id}`}>Login <b>{(p.nome as string) || (p.email as string)}</b> ({p.perfil as string}) · <Link className="underline" href="/configuracoes">Configurações</Link></p>
                ))}
                {achados.briefings.length > 0 && <p>{achados.briefings.length} briefing(s) enviados pelo link público</p>}
                {achados.propostas.length > 0 && <p>{achados.propostas.length} proposta(s) ligadas aos leads acima</p>}
                <a className="btn-secundario inline-block" href={`/configuracoes/privacidade/exportar?q=${encodeURIComponent(termo)}`}>Baixar tudo (JSON)</a>
                <p className="text-xs text-cinza">Para corrigir, abra o registro e edite. Para excluir: remova o contato, exclua o lead no funil, remova o login em Configurações ou anonimize o cliente na aba Privacidade da ficha.</p>
              </>
            )}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-extrabold tracking-wide text-cinza uppercase">Log de auditoria (últimos 100)</h2>
        <form className="flex flex-wrap gap-2" method="get">
          <input className="campo max-w-sm flex-1" name="log" defaultValue={filtroLog} placeholder="Filtrar por e-mail de quem fez ou tabela (ex.: contatos)" aria-label="Filtro do log" />
          <button className="btn-secundario">Filtrar</button>
        </form>
        {erroAuditoria ? (
          <p className="text-sm text-vermelho">O log ainda não existe. Rode o SQL supabase/migrations/20261214000000_lgpd.sql no Supabase.</p>
        ) : (
          <ul className="divide-y divide-linha rounded-2xl border border-linha bg-white text-sm">
            {linhas.length === 0 && <li className="px-4 py-3 text-cinza">Nada registrado ainda.</li>}
            {linhas.map((a) => (
              <li key={a.id} className="px-4 py-2">
                <span className="text-cinza">{formatarData(a.created_at, true)} · </span>
                <b>{a.usuario_email ?? "sistema"}</b> {ACOES[a.acao] ?? a.acao}
                {a.tabela ? ` em ${a.tabela}` : ""}
                {a.campos?.length ? ` (${a.campos.join(", ")})` : ""}
                {a.detalhe ? <span className="text-cinza"> · {a.detalhe}</span> : null}
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-cinza">
          O log guarda quem fez o quê e quais campos mudaram, sem os valores. Fica guardado por {PRAZOS.auditoriaAnos} anos.
        </p>
      </section>
    </div>
  );
}
