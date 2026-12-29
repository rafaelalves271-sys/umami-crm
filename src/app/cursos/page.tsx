import Image from "next/image";
import Link from "next/link";
import { carimboInicio } from "@/app/briefing/protecao";
import { formatarMoeda } from "@/lib/rotulos";
import { gratuito, lerFaq, lerPagina, linhas, produtosPublicados } from "@/lib/cursos";
import { CamposAntiRobo, Capa, CartaoProduto } from "./componentes";
import { FormPedido } from "./FormPedido";

export const dynamic = "force-dynamic";

export default async function Vitrine() {
  const [pagina, produtos] = await Promise.all([lerPagina(), produtosPublicados()]);
  const gratis = produtos.find((p) => p.tipo === "pdf" && gratuito(p));
  const ebooks = produtos.filter((p) => p.tipo === "pdf" && p.id !== gratis?.id);
  const pacotes = produtos.filter((p) => p.tipo === "pacote");
  const hotmart = produtos.filter((p) => p.tipo === "hotmart");
  const numeros = linhas(pagina.numeros);
  const paraQuem = linhas(pagina.para_quem);
  const faq = lerFaq(pagina.faq);
  const porNome = new Map(produtos.map((p) => [p.id, p]));

  // Agrupa os e-books pela "linha" (sem linha fica no grupo principal)
  const grupos = new Map<string, typeof ebooks>();
  for (const p of ebooks) {
    const chave = p.linha?.trim() || "";
    grupos.set(chave, [...(grupos.get(chave) ?? []), p]);
  }

  return (
    <main>
      {/* Abertura */}
      <section className="relative overflow-hidden bg-preto px-5 pt-14 pb-20 text-marfim md:pt-20 md:pb-28">
        <div className="absolute -right-28 -bottom-36 size-64 rounded-full bg-vermelho/90 md:-right-24 md:-bottom-24 md:size-96" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl">
          <p className="mb-4 text-sm font-bold tracking-widest text-marfim/60 uppercase">Umami Educação</p>
          <h1 className="max-w-3xl text-4xl leading-[1.05] font-extrabold md:text-6xl">{pagina.titulo}</h1>
          <p className="mt-5 max-w-2xl text-lg text-marfim/80">{pagina.subtitulo}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#catalogo" className="btn-primario px-6 py-3 text-base">Ver os materiais</a>
            {gratis && <a href="#gratis" className="btn border border-marfim/30 px-6 py-3 text-base text-marfim hover:bg-marfim/10">Baixar o e-book grátis</a>}
          </div>
        </div>
      </section>

      {/* Números */}
      {numeros.length > 0 && (
        <section className="border-b border-linha bg-white px-5 py-10">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-6 md:grid-cols-4">
            {numeros.map((n) => {
              const [destaque, ...resto] = n.split(" ");
              return (
                <div key={n}>
                  <dt className="text-3xl font-extrabold text-vermelho">{destaque}</dt>
                  <dd className="text-cinza">{resto.join(" ")}</dd>
                </div>
              );
            })}
          </dl>
        </section>
      )}

      {/* E-book grátis */}
      {gratis && (
        <section id="gratis" className="scroll-mt-20 px-5 py-16">
          <div className="mx-auto grid max-w-5xl items-center gap-10 rounded-3xl bg-marfim-escuro p-6 md:grid-cols-[260px_1fr] md:p-10">
            <Capa produto={gratis} className="mx-auto max-w-[260px]" />
            <div>
              <p className="selo mb-3 bg-verde/20 text-verde">Grátis</p>
              <h2 className="text-3xl font-extrabold">{gratis.titulo}</h2>
              {gratis.subtitulo && <p className="mt-2 text-cinza">{gratis.subtitulo}</p>}
              <div className="mt-6 max-w-md">
                <FormPedido produtoId={gratis.id} gratis>
                  <CamposAntiRobo inicio={carimboInicio()} />
                </FormPedido>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Catálogo */}
      <section id="catalogo" className="scroll-mt-20 px-5 py-16">
        <div className="mx-auto max-w-6xl space-y-14">
          <div>
            <h2 className="text-3xl font-extrabold md:text-4xl">Catálogo</h2>
            <p className="mt-2 text-cinza">Materiais diretos ao ponto, para ler no celular e aplicar no mesmo dia.</p>
          </div>
          {ebooks.length === 0 && hotmart.length === 0 && pacotes.length === 0 && (
            <p className="cartao text-center text-cinza">Os primeiros materiais estão chegando. Volte em breve!</p>
          )}
          {[...grupos.entries()].map(([linha, lista]) => (
            <div key={linha || "principal"}>
              {linha && <h3 className="mb-6 text-xl font-extrabold">{linha}</h3>}
              <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
                {lista.map((p) => <CartaoProduto key={p.id} produto={p} />)}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Pacotes */}
      {pacotes.map((pacote) => {
        const itens = pacote.itens_pacote.map((id) => porNome.get(id)).filter((p) => !!p);
        const somaAvulsa = itens.reduce((s, p) => s + Number(p.preco), 0);
        return (
          <section key={pacote.id} className="bg-preto px-5 py-16 text-marfim">
            <div className="mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-[1fr_300px]">
              <div>
                <p className="mb-3 text-sm font-bold tracking-widest text-vermelho uppercase">Coleção completa</p>
                <h2 className="text-3xl font-extrabold md:text-4xl">{pacote.titulo}</h2>
                {pacote.subtitulo && <p className="mt-3 text-marfim/80">{pacote.subtitulo}</p>}
                {itens.length > 0 && (
                  <ul className="mt-6 space-y-2">
                    {itens.map((p) => (
                      <li key={p.id} className="flex gap-2"><span className="text-vermelho">✓</span> {p.numero ? `${p.numero}. ` : ""}{p.titulo}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="rounded-3xl bg-marfim p-6 text-preto">
                {somaAvulsa > Number(pacote.preco) && <p className="text-sm text-cinza">Separados: <s>{formatarMoeda(somaAvulsa)}</s></p>}
                <p className="text-4xl font-extrabold">{formatarMoeda(Number(pacote.preco))}</p>
                {somaAvulsa > Number(pacote.preco) && (
                  <p className="mt-1 text-sm font-bold text-verde">Economia de {formatarMoeda(somaAvulsa - Number(pacote.preco))}</p>
                )}
                <Link href={`/cursos/${pacote.slug}`} className="btn-primario mt-5 w-full py-3 text-base">Quero a coleção</Link>
              </div>
            </div>
          </section>
        );
      })}

      {/* Cursos na Hotmart */}
      {hotmart.length > 0 && (
        <section className="px-5 py-16">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-3xl font-extrabold md:text-4xl">Cursos completos</h2>
            <p className="mt-2 mb-8 text-cinza">Aulas em vídeo, exercícios e certificado, com acesso pela plataforma Hotmart.</p>
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
              {hotmart.map((p) => <CartaoProduto key={p.id} produto={p} />)}
            </div>
          </div>
        </section>
      )}

      {/* Para quem é + sobre */}
      {(paraQuem.length > 0 || pagina.sobre) && (
        <section className="bg-white px-5 py-16">
          <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-2">
            {paraQuem.length > 0 && (
              <div>
                <h2 className="text-3xl font-extrabold">Para quem é</h2>
                <ul className="mt-6 space-y-3">
                  {paraQuem.map((l) => (
                    <li key={l} className="flex gap-3 rounded-2xl border border-linha p-4"><span className="font-extrabold text-vermelho">✓</span>{l}</li>
                  ))}
                </ul>
              </div>
            )}
            {pagina.sobre && (
              <div>
                <Image src="/marca/monograma-preto.png" alt="" width={44} height={56} className="mb-5" />
                <h2 className="text-3xl font-extrabold">Quem ensina</h2>
                <p className="mt-4 text-lg leading-relaxed whitespace-pre-line text-cinza">{pagina.sobre}</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Perguntas */}
      {faq.length > 0 && (
        <section className="px-5 py-16">
          <div className="mx-auto max-w-3xl">
            <h2 className="mb-6 text-3xl font-extrabold">Perguntas frequentes</h2>
            <div className="space-y-3">
              {faq.map((q) => (
                <details key={q.pergunta} className="group cartao">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">
                    {q.pergunta}
                    <span className="text-xl text-vermelho transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 whitespace-pre-line text-cinza">{q.resposta}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* WhatsApp */}
      {pagina.whatsapp && (
        <section className="px-5 pb-16">
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 rounded-3xl bg-vermelho p-8 text-center text-marfim">
            <h2 className="text-2xl font-extrabold">Ficou alguma dúvida?</h2>
            <p className="text-marfim/85">Fale com a gente pelo WhatsApp. A gente responde rapidinho.</p>
            <a
              href={`https://wa.me/${pagina.whatsapp}?text=${encodeURIComponent("Oi! Vim pela página de cursos da Umami e tenho uma dúvida.")}`}
              className="btn bg-marfim px-6 py-3 text-base text-preto hover:bg-white"
            >
              Chamar no WhatsApp
            </a>
          </div>
        </section>
      )}
    </main>
  );
}
