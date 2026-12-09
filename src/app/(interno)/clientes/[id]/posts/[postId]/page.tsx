import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirEquipe } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { linksAssinados } from "@/lib/arquivos";
import { FORMATOS, STATUS_POST, formatarData } from "@/lib/rotulos";
import type { Post, Tarefa, VersaoArte } from "@/lib/tipos";
import { listarEquipe } from "@/lib/dados";
import { Campo, FormAcao, Selecao } from "@/components/FormAcao";
import { EnviarArquivo } from "@/components/EnviarArquivo";
import { VisualizarArte } from "@/components/VisualizarArte";
import { atualizarPost, registrarVersao } from "../../../../conteudo-actions";
import { BotaoExcluirPost } from "./BotaoExcluirPost";
import { Tarefas } from "./Tarefas";

export const metadata: Metadata = { title: "Post" };

export default async function PostInterno({ params }: PageProps<"/clientes/[id]/posts/[postId]">) {
  await exigirEquipe();
  const { id, postId } = await params;
  const supabase = await createClient();
  const [{ data: post }, { data: versoesData }, { data: cliente }, { data: tarefas }, equipe] = await Promise.all([
    supabase.from("posts").select("*").eq("id", postId).eq("cliente_id", id).maybeSingle(),
    supabase.from("versoes_arte").select("*").eq("post_id", postId).order("numero", { ascending: false }),
    supabase.from("clientes").select("nome").eq("id", id).maybeSingle(),
    supabase.from("tarefas").select("*").eq("post_id", postId).order("created_at"),
    listarEquipe(),
  ]);
  if (!post || !cliente) notFound();
  const p = post as Post;
  const versoes = (versoesData ?? []) as VersaoArte[];
  const links = await linksAssinados("artes", versoes.map((v) => v.arquivo_path));
  const atual = versoes[0];
  const opcoesStatus = Object.fromEntries(Object.entries(STATUS_POST).map(([k, v]) => [k, v.nome]));

  return (
    <div className="mx-auto max-w-5xl">
      <Link href={`/clientes/${id}?aba=conteudo&mes=${p.data_publicacao.slice(0, 7)}`} className="text-sm text-cinza underline">← {cliente.nome as string}</Link>
      <div className="mt-2 mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold">{p.titulo}</h1>
        <span className={`selo ${STATUS_POST[p.status].classe}`}>{STATUS_POST[p.status].nome}</span>
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_340px]">
        <section className="space-y-4">
          {atual ? (
            <>
              <VisualizarArte url={links[atual.arquivo_path]} caminho={atual.arquivo_path} titulo={p.titulo} />
              <p className="text-sm text-cinza">Versão {atual.numero} · enviada em {formatarData(atual.created_at, true)}</p>
            </>
          ) : (
            <div className="cartao text-cinza">Nenhuma arte enviada ainda. Envie a primeira versão para o cliente aprovar.</div>
          )}
          <EnviarArquivo
            bucket="artes"
            pasta={`${id}/${postId}`}
            aceitar="image/*,video/*,application/pdf"
            rotulo={atual ? "Enviar nova versão" : "Enviar arte para aprovação"}
            aoEnviar={registrarVersao.bind(null, postId)}
          />
          {versoes.length > 0 && (
            <div>
              <h2 className="mb-2 text-sm font-extrabold tracking-wide text-cinza uppercase">Histórico de versões</h2>
              <ul className="space-y-2">
                {versoes.map((v) => (
                  <li key={v.id} className="cartao flex items-start justify-between gap-3 p-3 text-sm">
                    <div>
                      <p className="font-bold">Versão {v.numero} · {formatarData(v.created_at, true)}</p>
                      <p>
                        {v.decisao === "pendente" && <span className="text-cinza">Aguardando o cliente</span>}
                        {v.decisao === "aprovada" && <span className="font-bold text-verde">Aprovada em {formatarData(v.decidido_em, true)}</span>}
                        {v.decisao === "ajuste" && <span className="font-bold text-vermelho">Ajuste pedido: </span>}
                        {v.decisao === "ajuste" && v.comentario_cliente}
                      </p>
                    </div>
                    {links[v.arquivo_path] && <a className="underline" href={links[v.arquivo_path]} target="_blank" rel="noreferrer">Abrir</a>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <aside className="h-fit space-y-4">
          <Tarefas tarefas={(tarefas ?? []) as Tarefa[]} postId={p.id} clienteId={id} equipe={equipe} />
          <div className="cartao p-4">
          <FormAcao acao={atualizarPost} limparAoSalvar={false}>
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="cliente_id" value={id} />
            <Campo nome="titulo" rotulo="Título" padrao={p.titulo} obrigatorio />
            <div className="grid grid-cols-2 gap-3">
              <Campo nome="data_publicacao" rotulo="Publicação" tipo="date" padrao={p.data_publicacao} obrigatorio />
              <Selecao nome="formato" rotulo="Formato" opcoes={FORMATOS} padrao={p.formato} />
            </div>
            <div>
              <label className="rotulo" htmlFor="legenda">Legenda</label>
              <textarea className="campo min-h-32" id="legenda" name="legenda" defaultValue={p.legenda ?? ""} />
            </div>
            <Campo nome="prazo_aprovacao" rotulo="Prazo de aprovação" tipo="date" padrao={p.prazo_aprovacao} />
            <Selecao nome="status" rotulo="Status" opcoes={opcoesStatus} padrao={p.status} />
          </FormAcao>
          <div className="mt-4 border-t border-linha pt-3">
            <BotaoExcluirPost id={p.id} clienteId={id} titulo={p.titulo} />
          </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
