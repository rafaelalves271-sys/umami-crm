import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirCliente } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";
import { linksAssinados } from "@/lib/arquivos";
import { FORMATOS, STATUS_POST, formatarData } from "@/lib/rotulos";
import type { Post, VersaoArte } from "@/lib/tipos";
import { VisualizarArte } from "@/components/VisualizarArte";
import { Aprovacao } from "./Aprovacao";

export const metadata: Metadata = { title: "Aprovação" };

export default async function PostPortal({ params }: PageProps<"/portal/posts/[id]">) {
  await exigirCliente();
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: post }, { data: versoesData }] = await Promise.all([
    supabase.from("posts").select("*").eq("id", id).maybeSingle(),
    supabase.from("versoes_arte").select("*").eq("post_id", id).order("numero", { ascending: false }),
  ]);
  if (!post) notFound();
  const p = post as Post;
  const versoes = (versoesData ?? []) as VersaoArte[];
  const atual = versoes[0];
  const links = await linksAssinados("artes", atual ? [atual.arquivo_path] : []);

  return (
    <div>
      <Link href={`/portal/calendario?mes=${p.data_publicacao.slice(0, 7)}`} className="text-sm text-cinza underline">← Calendário</Link>
      <div className="mt-2 mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold">{p.titulo}</h1>
        <span className={`selo ${STATUS_POST[p.status].classe}`}>{STATUS_POST[p.status].nome}</span>
      </div>
      <div className="grid gap-6 md:grid-cols-[1fr_340px]">
        <section>
          {atual ? (
            <VisualizarArte url={links[atual.arquivo_path]} caminho={atual.arquivo_path} titulo={p.titulo} />
          ) : (
            <div className="cartao text-cinza">A arte deste post ainda está em produção.</div>
          )}
        </section>
        <aside className="space-y-4">
          <div className="cartao p-4 text-sm">
            <p><span className="font-bold">Publicação:</span> {formatarData(p.data_publicacao)}</p>
            <p><span className="font-bold">Formato:</span> {FORMATOS[p.formato]}</p>
            {p.prazo_aprovacao && <p><span className="font-bold">Aprovar até:</span> {formatarData(p.prazo_aprovacao)}</p>}
            {p.legenda && (
              <div className="mt-3 border-t border-linha pt-3">
                <p className="rotulo">Legenda</p>
                <p className="whitespace-pre-line">{p.legenda}</p>
              </div>
            )}
          </div>
          {atual && atual.decisao === "pendente" && <Aprovacao versaoId={atual.id} numero={atual.numero} />}
          {atual && atual.decisao === "aprovada" && <p className="cartao p-4 font-bold text-verde">Você aprovou a versão {atual.numero} em {formatarData(atual.decidido_em, true)}.</p>}
          {atual && atual.decisao === "ajuste" && (
            <p className="cartao p-4 text-sm"><span className="font-bold text-vermelho">Ajuste pedido:</span> {atual.comentario_cliente}<br /><span className="text-cinza">A equipe vai enviar uma nova versão.</span></p>
          )}
          {versoes.length > 1 && (
            <div className="text-sm">
              <p className="rotulo">Versões anteriores</p>
              <ul className="space-y-1">
                {versoes.slice(1).map((v) => (
                  <li key={v.id} className="text-cinza">Versão {v.numero}: {v.decisao === "ajuste" ? `ajuste pedido (${v.comentario_cliente})` : v.decisao === "aprovada" ? "aprovada" : "substituída"}</li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
