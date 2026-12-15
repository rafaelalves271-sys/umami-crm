import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { formatarData, formatarMoeda, hojeIsoData, totaisProposta } from "@/lib/rotulos";
import type { ItemProposta, Proposta } from "@/lib/tipos";
import { Resposta } from "./Resposta";
import { LinkExpirado } from "@/components/LinkExpirado";
import { propostaExpirada } from "@/lib/privacidade";

export const metadata: Metadata = { title: "Proposta Umami", robots: { index: false, follow: false } };

const SERVICOS = [
  ["Fotografia gastronômica", "Pratos, bebidas, ambiente e equipe com luz e direção pensadas para dar fome."],
  ["Vídeos e reels", "Conteúdo em movimento para Instagram, delivery e anúncios."],
  ["Gestão de redes sociais", "Calendário, artes, legendas e publicação com aprovação simples pelo app."],
  ["Fotos para delivery", "Cardápio padronizado para iFood e apps, que aumenta a conversão."],
];

const DIFERENCIAIS = [
  ["Especialistas em comida", "Só trabalhamos com gastronomia. Sabemos o que faz um prato vender."],
  ["Experiência comprovada", "9 anos de mercado e mais de 150 empresas atendidas na Bahia."],
  ["Tudo em um lugar", "Foto, vídeo e redes sociais com a mesma equipe e a mesma identidade."],
  ["Processo transparente", "Calendário, aprovação de artes e relatórios mensais na área do cliente."],
];

export default async function PropostaPublica({ params }: PageProps<"/p/[token]">) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();
  const admin = createAdminClient();
  const { data } = await admin.from("propostas").select("*").eq("token", token).maybeSingle();
  if (!data) notFound();
  const p = data as Proposta;
  if (propostaExpirada(p.validade)) return <LinkExpirado oQue="da proposta" />;
  const { data: itensData } = await admin.from("proposta_itens").select("*").eq("proposta_id", p.id).order("ordem");
  const itens = (itensData ?? []) as ItemProposta[];
  const t = totaisProposta(itens, p.desconto_percentual);

  // Primeira abertura pelo cliente: marca como visualizada
  if (!p.visualizada_em && (p.status === "enviada" || p.status === "rascunho")) {
    await admin.from("propostas").update({ visualizada_em: new Date().toISOString(), status: "visualizada" }).eq("id", p.id);
  }
  const vencida = p.validade < hojeIsoData() && p.status !== "aceita";
  const respondida = p.status === "aceita" || p.status === "recusada";
  const temDesconto = p.desconto_percentual > 0;
  const desconto = String(p.desconto_percentual).replace(".", ",");

  return (
    <main className="min-h-dvh bg-marfim text-preto print:bg-white">
      {/* Capa */}
      <section className="bg-preto px-6 py-14 text-marfim print:py-10">
        <div className="mx-auto max-w-3xl">
          <Image src="/marca/monograma-marfim.png" alt="Umami Estúdio Criativo" width={72} height={72} className="mb-8 h-16 w-auto select-none" priority />
          <p className="mb-2 text-sm font-bold tracking-widest text-marfim/70 uppercase">Proposta para {p.restaurante}</p>
          <h1 className="text-3xl leading-tight font-extrabold md:text-5xl">Fotografia, vídeo e marketing para o seu restaurante</h1>
          <p className="mt-4 text-marfim/80">
            {p.contato_nome ? `Aos cuidados de ${p.contato_nome} · ` : ""}Válida até {formatarData(p.validade)}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-3xl space-y-12 px-6 py-12">
        {p.observacoes && <p className="rounded-2xl border-l-4 border-vermelho bg-white p-5 text-lg whitespace-pre-line">{p.observacoes}</p>}

        <section>
          <h2 className="mb-3 text-sm font-extrabold tracking-widest text-vermelho uppercase">Quem somos</h2>
          <p className="text-lg">
            A Umami Estúdio Criativo é um estúdio de audiovisual e marketing dedicado a restaurantes e delivery. Fundado por Rafael Alves, reúne 9 anos de
            experiência e mais de 150 empresas atendidas na Bahia, sempre com um objetivo: fazer a sua comida vender mais pelo olhar.
          </p>
        </section>

        <section>
          <h2 className="mb-4 text-sm font-extrabold tracking-widest text-vermelho uppercase">O que fazemos</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {SERVICOS.map(([titulo, texto]) => (
              <div key={titulo} className="rounded-2xl bg-white p-5 break-inside-avoid">
                <p className="font-extrabold">{titulo}</p>
                <p className="mt-1 text-sm text-cinza">{texto}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="break-before-page">
          <h2 className="mb-4 text-sm font-extrabold tracking-widest text-vermelho uppercase">Proposta</h2>
          <div className="space-y-4">
            {itens.map((i) => (
              <div key={i.id} className="rounded-2xl bg-white p-5 break-inside-avoid">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-lg font-extrabold">{i.quantidade > 1 ? `${i.quantidade}× ` : ""}{i.nome}</p>
                  <p className="font-extrabold">
                    {formatarMoeda(i.valor * i.quantidade)}
                    <span className="text-sm font-normal text-cinza">{i.recorrencia === "mensal" ? "/mês" : ""}</span>
                  </p>
                </div>
                {i.descricao && <p className="mt-1 text-sm text-cinza">{i.descricao}</p>}
                {i.itens.length > 0 && (
                  <ul className="mt-3 space-y-1 text-sm">
                    {i.itens.map((x) => <li key={x} className="flex gap-2"><span className="text-verde">✓</span>{x}</li>)}
                  </ul>
                )}
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-2xl bg-preto p-6 text-marfim break-inside-avoid">
            {t.mensal > 0 && (
              <div className="flex items-baseline justify-between gap-3">
                <span>Investimento mensal</span>
                <span className="text-right">
                  {temDesconto && <span className="mr-2 text-sm text-marfim/60 line-through">{formatarMoeda(t.mensal)}</span>}
                  <span className="text-2xl font-extrabold">{formatarMoeda(t.mensalFinal)}</span>
                </span>
              </div>
            )}
            {t.avulso > 0 && (
              <div className="mt-2 flex items-baseline justify-between gap-3">
                <span>Investimento único</span>
                <span className="text-right">
                  {temDesconto && <span className="mr-2 text-sm text-marfim/60 line-through">{formatarMoeda(t.avulso)}</span>}
                  <span className="text-2xl font-extrabold">{formatarMoeda(t.avulsoFinal)}</span>
                </span>
              </div>
            )}
            {temDesconto && <p className="mt-3 text-sm text-marfim/70">Inclui {desconto}% de desconto exclusivo.</p>}
          </div>
        </section>

        <section className="break-inside-avoid">
          <h2 className="mb-4 text-sm font-extrabold tracking-widest text-vermelho uppercase">Por que a Umami</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {DIFERENCIAIS.map(([titulo, texto]) => (
              <div key={titulo} className="border-l-4 border-verde pl-4">
                <p className="font-extrabold">{titulo}</p>
                <p className="text-sm text-cinza">{texto}</p>
              </div>
            ))}
          </div>
        </section>

        {p.condicoes && (
          <section className="break-inside-avoid">
            <h2 className="mb-3 text-sm font-extrabold tracking-widest text-vermelho uppercase">Condições</h2>
            <p className="text-sm whitespace-pre-line text-cinza">{p.condicoes}</p>
          </section>
        )}

        <section className="rounded-2xl bg-white p-6 break-inside-avoid">
          {p.status === "aceita" && <p className="text-center text-lg font-extrabold text-verde">Proposta aceita em {formatarData(p.respondida_em)}. Obrigado pela confiança!</p>}
          {p.status === "recusada" && <p className="text-center text-cinza">Esta proposta foi recusada em {formatarData(p.respondida_em)}. Se mudar de ideia, é só chamar a gente.</p>}
          {!respondida && vencida && <p className="text-center text-cinza">Esta proposta venceu em {formatarData(p.validade)}. Fale com a gente para atualizarmos os valores.</p>}
          {!respondida && !vencida && (
            <>
              <p className="mb-4 text-center text-lg font-extrabold">Vamos fazer a sua comida vender mais?</p>
              <Resposta token={p.token} />
            </>
          )}
        </section>

        <footer className="space-y-1 text-center text-sm text-cinza">
          <Image src="/marca/monograma-preto.png" alt="" width={40} height={40} className="mx-auto mb-3 h-10 w-auto select-none" />
          <p>
            <a className="underline" href="https://wa.me/5573988758886">WhatsApp (73) 98875-8886</a> ·{" "}
            <a className="underline" href="https://instagram.com/umamiestudiocriativo">@umamiestudiocriativo</a>
          </p>
          <p>umamiestudiocriativo@gmail.com</p>
          <p><a className="underline" href="/privacidade">Política de Privacidade</a></p>
        </footer>
      </div>
    </main>
  );
}
