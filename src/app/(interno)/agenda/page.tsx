import type { Metadata } from "next";
import Link from "next/link";
import { exigirEquipe } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { listarEquipe, opcoesCliente } from "@/lib/dados";
import { hojeIsoData, lerMes, limitesMes } from "@/lib/rotulos";
import type { Cliente, Sessao } from "@/lib/tipos";
import { AgendaMes, type CaptacaoPost } from "./AgendaMes";

export const metadata: Metadata = { title: "Agenda" };

export default async function Agenda({ searchParams }: PageProps<"/agenda">) {
  const usuario = await exigirEquipe();
  const [sp, equipe, supabase] = await Promise.all([searchParams, listarEquipe(), createClient()]);
  const mes = lerMes(sp.mes);
  const { inicio, fim } = limitesMes(mes);
  const pessoa = typeof sp.pessoa === "string" && (sp.pessoa === "todos" || equipe.some((e) => e.id === sp.pessoa)) ? sp.pessoa : usuario.id;

  let qSessoes = supabase
    .from("sessoes")
    .select("id, titulo, data, inicio, fim, local, observacoes, responsavel_id, cliente:clientes!sessoes_cliente_id_fkey(id, nome, avulso)")
    .gte("data", inicio)
    .lte("data", fim)
    .order("data")
    .order("inicio", { nullsFirst: true });
  // Etapas de captação dos posts, marcadas na página de cada post
  let qCaptacoes = supabase
    .from("tarefas")
    .select("id, prazo, concluida_em, responsavel_id, post:posts!tarefas_post_id_fkey(id, titulo, cliente_id, cliente:clientes!posts_cliente_id_fkey(nome))")
    .eq("etapa", "captacao")
    .gte("prazo", inicio)
    .lte("prazo", fim)
    .order("prazo");
  if (pessoa !== "todos") {
    qSessoes = qSessoes.eq("responsavel_id", pessoa);
    qCaptacoes = qCaptacoes.eq("responsavel_id", pessoa);
  }
  const [sessoesR, captacoesR, clientesR] = await Promise.all([qSessoes, qCaptacoes, supabase.from("clientes").select("*").order("nome")]);

  const erro = sessoesR.error ?? captacoesR.error;
  if (erro) {
    console.error("Erro ao ler a agenda:", erro.code, erro.message);
    const faltaSql = erro.code === "PGRST205" || erro.code === "42P01";
    return (
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-4 text-2xl font-extrabold">Agenda</h1>
        <p className="cartao text-sm">
          {faltaSql
            ? "Falta rodar o SQL “sessoes.sql” no Supabase (SQL Editor) para ligar esta área."
            : "Não foi possível carregar a agenda. Atualize a página em alguns instantes."}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Agenda</h1>
          <p className="text-sm text-cinza">Suas sessões de captação no mês. Clique num dia para marcar uma sessão.</p>
        </div>
        <nav className="flex flex-wrap gap-2 text-sm">
          {[{ id: usuario.id, nome: "Minhas" }, ...equipe.filter((e) => e.id !== usuario.id), { id: "todos", nome: "Todas" }].map((p) => (
            <Link key={p.id} href={`/agenda?pessoa=${p.id}&mes=${mes}`} className={`selo border ${pessoa === p.id ? "border-preto bg-preto text-marfim" : "border-linha bg-white"}`}>
              {p.nome}
            </Link>
          ))}
        </nav>
      </div>
      <AgendaMes
        key={`${mes}-${pessoa}`}
        mes={mes}
        base={`/agenda?pessoa=${pessoa}`}
        hoje={hojeIsoData()}
        sessoes={(sessoesR.data ?? []) as unknown as Sessao[]}
        captacoes={(captacoesR.data ?? []) as unknown as CaptacaoPost[]}
        clientes={opcoesCliente((clientesR.data ?? []) as Cliente[])}
        equipe={equipe}
        responsavelPadrao={pessoa === "todos" ? usuario.id : pessoa}
      />
    </div>
  );
}
