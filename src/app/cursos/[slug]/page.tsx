import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { carimboInicio } from "@/app/briefing/protecao";
import { createAdminClient } from "@/lib/supabase/server";
import { gratuito, lerPagina, urlCapa, type ProdutoCurso } from "@/lib/cursos";
import { CamposAntiRobo, Capa, Preco } from "../componentes";
import { FormPedido } from "../FormPedido";

export const dynamic = "force-dynamic";

async function buscar(slug: string) {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const { data } = await createAdminClient().from("cursos_produtos").select("*").eq("slug", slug).eq("publicado", true).maybeSingle();
  return data as ProdutoCurso | null;
}

export async function generateMetadata({ params }: PageProps<"/cursos/[slug]">): Promise<Metadata> {
  const p = await buscar((await params).slug);
  if (!p) return {};
  const capa = urlCapa(p.capa_path);
  return { title: p.titulo, description: p.subtitulo ?? undefined, openGraph: { title: p.titulo, description: p.subtitulo ?? undefined, images: capa ? [capa] : undefined } };
}

export default async function PaginaProduto({ params }: PageProps<"/cursos/[slug]">) {
  const produto = await buscar((await params).slug);
  if (!produto) notFound();
  const pagina = await lerPagina();
  const livre = gratuito(produto);

  let itens: ProdutoCurso[] = [];
  if (produto.tipo === "pacote" && produto.itens_pacote.length) {
    const { data } = await createAdminClient().from("cursos_produtos").select("*").in("id", produto.itens_pacote).order("ordem");
    itens = (data ?? []) as ProdutoCurso[];
  }

  return (
    <main className="px-5 py-10 md:py-16">
      <div className="mx-auto max-w-5xl">
        <Link href="/cursos#catalogo" className="text-sm font-bold text-cinza hover:text-preto">← Voltar ao catálogo</Link>
        <div className="mt-6 grid gap-10 md:grid-cols-[320px_1fr]">
          <div className="md:sticky md:top-24 md:self-start">
            <Capa produto={produto} className="mx-auto max-w-[320px]" />
          </div>
          <div>
            {produto.numero && <p className="text-sm font-bold tracking-widest text-vermelho uppercase">E-book {produto.numero}</p>}
            <h1 className="mt-1 text-3xl leading-tight font-extrabold md:text-4xl">{produto.titulo}</h1>
            {produto.subtitulo && <p className="mt-3 text-lg text-cinza">{produto.subtitulo}</p>}
            <div className="mt-5"><Preco produto={produto} grande /></div>

            {produto.descricao && <div className="mt-8 text-[17px] leading-relaxed whitespace-pre-line">{produto.descricao}</div>}

            {itens.length > 0 && (
              <div className="mt-8">
                <h2 className="mb-4 text-xl font-extrabold">O que vem na coleção</h2>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {itens.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 rounded-2xl border border-linha bg-white p-3">
                      <div className="w-14 shrink-0"><Capa produto={i} mini /></div>
                      <span className="font-bold">{i.titulo}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="cartao mt-10" id="comprar">
              {produto.tipo === "hotmart" ? (
                produto.link_hotmart ? (
                  <div className="space-y-3 text-center">
                    <p className="text-cinza">Este curso fica na Hotmart, com aulas em vídeo e certificado.</p>
                    <a href={produto.link_hotmart} className="btn-primario w-full py-3 text-base" rel="noopener">Garantir minha vaga na Hotmart</a>
                  </div>
                ) : (
                  <p className="text-center text-cinza">Inscrições abrem em breve.</p>
                )
              ) : (
                <>
                  <h2 className="mb-4 text-xl font-extrabold">{livre ? "Receba grátis" : "Garanta o seu"}</h2>
                  <FormPedido produtoId={produto.id} gratis={livre}>
                    <CamposAntiRobo inicio={carimboInicio()} />
                  </FormPedido>
                </>
              )}
            </div>
            {pagina.whatsapp && (
              <p className="mt-4 text-center text-sm text-cinza">
                Dúvidas? <a className="font-bold text-vermelho underline" href={`https://wa.me/${pagina.whatsapp}?text=${encodeURIComponent(`Oi! Tenho uma dúvida sobre "${produto.titulo}".`)}`}>Fale com a gente no WhatsApp</a>
              </p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
