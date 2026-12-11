import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { TOKEN, produtosPublicados, type ProdutoCurso } from "@/lib/cursos";
import { Capa, CartaoProduto } from "../../componentes";

export const metadata: Metadata = { title: "Minha área do aluno", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AreaDoAluno({ params }: PageProps<"/cursos/acesso/[token]">) {
  const { token } = await params;
  if (!TOKEN.test(token)) notFound();
  const admin = createAdminClient();
  const { data: aluno } = await admin.from("cursos_alunos").select("id, nome, email").eq("token", token).maybeSingle();
  if (!aluno) notFound();

  const { data: acessos } = await admin.from("cursos_acessos").select("produto_id, created_at").eq("aluno_id", aluno.id).order("created_at");
  const ids = (acessos ?? []).map((a) => a.produto_id as string);
  const { data: meusData } = ids.length ? await admin.from("cursos_produtos").select("*").in("id", ids) : { data: [] };
  const meus = ((meusData ?? []) as ProdutoCurso[]).sort((a, b) => a.ordem - b.ordem);
  const outros = (await produtosPublicados()).filter((p) => !ids.includes(p.id) && p.tipo !== "pacote");

  return (
    <main className="px-5 py-10 md:py-14">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm font-bold tracking-widest text-vermelho uppercase">Área do aluno</p>
        <h1 className="mt-1 text-3xl font-extrabold">Oi, {(aluno.nome as string).split(" ")[0]}!</h1>
        <p className="mt-2 text-cinza">
          Aqui ficam todos os seus materiais. Este link é pessoal: guarde nos favoritos e não compartilhe. Os PDFs saem com o seu nome e e-mail ({aluno.email}).
        </p>

        <div className="mt-8 space-y-4">
          {meus.length === 0 && <p className="cartao text-cinza">Você ainda não tem materiais liberados.</p>}
          {meus.map((p) => (
            <div key={p.id} className="cartao flex items-center gap-4">
              <div className="w-20 shrink-0 sm:w-24"><Capa produto={p} mini /></div>
              <div className="min-w-0 flex-1">
                <h2 className="font-extrabold">{p.titulo}</h2>
                {p.subtitulo && <p className="mt-1 line-clamp-2 text-sm text-cinza">{p.subtitulo}</p>}
                <div className="mt-3">
                  {p.arquivo_path ? (
                    <a href={`/cursos/acesso/${token}/baixar/${p.id}`} className="btn-primario">Baixar PDF</a>
                  ) : (
                    <span className="text-sm text-cinza">Arquivo em preparação. Avisaremos por e-mail.</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {outros.length > 0 && (
          <section className="mt-16">
            <h2 className="mb-6 text-2xl font-extrabold">Continue aprendendo</h2>
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
              {outros.slice(0, 8).map((p) => <CartaoProduto key={p.id} produto={p} />)}
            </div>
            <p className="mt-8 text-center"><Link href="/cursos#catalogo" className="font-bold text-vermelho underline">Ver catálogo completo</Link></p>
          </section>
        )}
      </div>
    </main>
  );
}
