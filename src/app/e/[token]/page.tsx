import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { linkExpirado } from "@/lib/privacidade";
import { LinkExpirado } from "@/components/LinkExpirado";
import type { Entrega } from "@/lib/tipos";
import { CartaoEntrega } from "@/components/CartaoEntrega";
import { ConvitePlanoMensal } from "@/components/ConvitePlanoMensal";
import { pedirPlanoMensalPeloLink } from "./actions";

export const metadata: Metadata = { title: "Suas fotos e vídeos · Umami", robots: { index: false, follow: false } };

/** Página pública de uma entrega, aberta pelo link secreto do e-mail (sem login). */
export default async function EntregaPublica({ params }: PageProps<"/e/[token]">) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();
  const admin = createAdminClient();
  const { data } = await admin.from("entregas").select("*, arquivos:entrega_arquivos(*)").eq("token", token).maybeSingle();
  if (!data) notFound();
  const entrega = data as Entrega;
  if (linkExpirado(entrega.link_expira_em)) return <LinkExpirado oQue="das fotos e vídeos" />;
  const { data: cliente } = await admin.from("clientes").select("nome, avulso").eq("id", entrega.cliente_id).maybeSingle();

  const caminhos = entrega.arquivos.map((a) => a.arquivo_path);
  const assinar = async (baixar: boolean) => {
    if (!caminhos.length) return {} as Record<string, string>;
    const { data: links } = await admin.storage.from("entregas").createSignedUrls(caminhos, 3600, baixar ? { download: true } : undefined);
    return Object.fromEntries((links ?? []).filter((l) => l.path && l.signedUrl).map((l) => [l.path as string, l.signedUrl as string])) as Record<string, string>;
  };
  const [baixar, ver] = await Promise.all([assinar(true), assinar(false)]);

  return (
    <main className="min-h-dvh bg-marfim text-preto">
      <section className="bg-preto px-6 py-10 text-marfim">
        <div className="mx-auto max-w-4xl">
          <Image src="/marca/monograma-marfim.png" alt="Umami Estúdio Criativo" width={56} height={72} className="mb-6 h-14 w-auto select-none" priority />
          <p className="text-sm font-bold tracking-widest text-marfim/70 uppercase">{(cliente?.nome as string) ?? "Seu restaurante"}</p>
          <h1 className="text-3xl leading-tight font-extrabold">Suas fotos e vídeos estão prontos</h1>
        </div>
      </section>
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">
        <CartaoEntrega entrega={entrega} ver={ver} baixar={baixar} />
        {cliente?.avulso && <ConvitePlanoMensal acao={pedirPlanoMensalPeloLink} token={token} />}
        <p className="text-center text-xs text-cinza">Umami Estúdio Criativo · Fotografia, vídeo e marketing para restaurantes · <Link className="underline" href="/privacidade">Privacidade</Link></p>
      </div>
    </main>
  );
}
