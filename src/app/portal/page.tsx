import type { Metadata } from "next";
import Link from "next/link";
import { exigirCliente } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";
import { FORMATOS, STATUS_POST, diasAPartirDeAgoraIso, formatarData, hojeIsoData, nomeMes } from "@/lib/rotulos";
import type { Post, Relatorio } from "@/lib/tipos";

export const metadata: Metadata = { title: "Área do cliente" };

export default async function InicioPortal() {
  const usuario = await exigirCliente();
  const supabase = await createClient();
  const hoje = hojeIsoData();
  const [{ data: pendentes }, { data: proximos }, { data: relatorio }, { count: briefingsRedes }, { data: cliente }] = await Promise.all([
    supabase.from("posts").select("*").eq("status", "aguardando_aprovacao").order("data_publicacao"),
    supabase
      .from("posts")
      .select("*")
      .gte("data_publicacao", hoje)
      .lte("data_publicacao", diasAPartirDeAgoraIso(14).slice(0, 10))
      .neq("status", "aguardando_aprovacao")
      .order("data_publicacao")
      .limit(8),
    supabase.from("relatorios").select("*").order("mes", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("briefings").select("id", { count: "exact", head: true }).eq("tipo", "redes_sociais"),
    supabase.from("clientes").select("avulso").eq("id", usuario.cliente_id).maybeSingle(),
  ]);
  const aAprovar = (pendentes ?? []) as Post[];
  const agenda = (proximos ?? []) as Post[];
  const ultimo = relatorio as Relatorio | null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold">Olá{usuario.nome ? `, ${usuario.nome.split(" ")[0]}` : ""}!</h1>
        <p className="text-cinza">Aqui você acompanha e aprova o conteúdo do seu restaurante.</p>
      </div>

      {briefingsRedes === 0 && !cliente?.avulso && (
        <Link href="/portal/briefings/redes-sociais" className="cartao flex flex-wrap items-center justify-between gap-3 border-vermelho/50 p-4 hover:border-vermelho">
          <div>
            <p className="font-extrabold">Conte sobre o seu restaurante</p>
            <p className="text-sm text-cinza">Preencha o briefing de redes sociais para criarmos posts com a cara de vocês.</p>
          </div>
          <span className="btn-primario">Preencher briefing</span>
        </Link>
      )}

      <section>
        <h2 className="mb-3 text-sm font-extrabold tracking-wide uppercase">
          {aAprovar.length > 0 ? <span className="text-vermelho">Para você aprovar ({aAprovar.length})</span> : <span className="text-cinza">Para você aprovar</span>}
        </h2>
        {aAprovar.length === 0 ? (
          <p className="cartao text-cinza">Nada pendente. Avisaremos por e-mail quando houver arte nova.</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {aAprovar.map((p) => (
              <li key={p.id}>
                <Link href={`/portal/posts/${p.id}`} className="cartao block border-vermelho/50 p-4 hover:border-vermelho">
                  <p className="font-extrabold">{p.titulo}</p>
                  <p className="text-sm text-cinza">{FORMATOS[p.formato]} · publicação {formatarData(p.data_publicacao)}</p>
                  {p.prazo_aprovacao && <p className="mt-1 text-sm font-bold text-vermelho">Aprovar até {formatarData(p.prazo_aprovacao)}</p>}
                  <span className="btn-primario mt-3">Ver e aprovar</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section>
          <h2 className="mb-3 text-sm font-extrabold tracking-wide text-cinza uppercase">Próximas duas semanas</h2>
          {agenda.length === 0 ? (
            <p className="text-sm text-cinza">Nada agendado. <Link className="underline" href="/portal/calendario">Ver calendário</Link></p>
          ) : (
            <ul className="divide-y divide-linha rounded-2xl border border-linha bg-white">
              {agenda.map((p) => (
                <li key={p.id}>
                  <Link href={`/portal/posts/${p.id}`} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div>
                      <p className="font-bold">{p.titulo}</p>
                      <p className="text-xs text-cinza">{formatarData(p.data_publicacao)} · {FORMATOS[p.formato]}</p>
                    </div>
                    <span className={`selo ${STATUS_POST[p.status].classe}`}>{STATUS_POST[p.status].nome}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2 className="mb-3 text-sm font-extrabold tracking-wide text-cinza uppercase">Último relatório</h2>
          {ultimo ? (
            <Link href="/portal/relatorios" className="cartao block p-4">
              <p className="font-extrabold capitalize">{nomeMes(ultimo.mes.slice(0, 7))}</p>
              {ultimo.resumo && <p className="mt-1 line-clamp-3 text-sm">{ultimo.resumo}</p>}
              <span className="mt-2 inline-block text-sm font-bold text-vermelho underline">Abrir relatórios</span>
            </Link>
          ) : (
            <p className="text-sm text-cinza">O primeiro relatório aparece aqui no início do próximo mês.</p>
          )}
        </section>
      </div>
    </div>
  );
}
