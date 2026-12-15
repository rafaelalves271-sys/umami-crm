import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { linkExpirado } from "@/lib/privacidade";
import { LinkExpirado } from "@/components/LinkExpirado";
import { nomeMes } from "@/lib/rotulos";
import type { Relatorio } from "@/lib/tipos";

export const metadata: Metadata = { title: "Relatório mensal · Umami", robots: { index: false, follow: false } };

/** Página pública de um relatório, aberta pelo link secreto do e-mail (sem login). */
export default async function RelatorioPublico({ params }: PageProps<"/r/[token]">) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();
  const admin = createAdminClient();
  const { data } = await admin.from("relatorios").select("*").eq("token", token).maybeSingle();
  if (!data) notFound();
  const r = data as Relatorio;
  if (linkExpirado(r.link_expira_em)) return <LinkExpirado oQue="do relatório" />;
  const [{ data: cliente }, { data: ver }, { data: baixar }] = await Promise.all([
    admin.from("clientes").select("nome").eq("id", r.cliente_id).maybeSingle(),
    admin.storage.from("relatorios").createSignedUrl(r.arquivo_path, 3600),
    admin.storage.from("relatorios").createSignedUrl(r.arquivo_path, 3600, { download: true }),
  ]);

  return (
    <main className="min-h-dvh bg-marfim text-preto">
      <section className="bg-preto px-6 py-10 text-marfim">
        <div className="mx-auto max-w-3xl">
          <Image src="/marca/monograma-marfim.png" alt="Umami Estúdio Criativo" width={56} height={72} className="mb-6 h-14 w-auto select-none" priority />
          <p className="text-sm font-bold tracking-widest text-marfim/70 uppercase">{(cliente?.nome as string) ?? "Seu restaurante"}</p>
          <h1 className="text-3xl leading-tight font-extrabold capitalize">Relatório de {nomeMes(r.mes.slice(0, 7))}</h1>
        </div>
      </section>
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        <section className="cartao space-y-4">
          {r.resumo && <p className="text-lg whitespace-pre-line">{r.resumo}</p>}
          <div className="flex flex-wrap gap-3">
            {ver?.signedUrl && <a className="btn-primario" href={ver.signedUrl} target="_blank" rel="noreferrer">Abrir relatório (PDF)</a>}
            {baixar?.signedUrl && <a className="btn-secundario" href={baixar.signedUrl}>Baixar PDF</a>}
          </div>
          {!ver?.signedUrl && <p className="text-sm text-cinza">O arquivo não está disponível no momento. Fale com a equipe da Umami.</p>}
        </section>
        <p className="text-center text-sm text-cinza">
          Tem login na área do cliente? <Link className="font-bold text-vermelho underline" href="/portal/relatorios">Veja todos os relatórios</Link>
        </p>
        <p className="text-center text-xs text-cinza">Umami Estúdio Criativo · Fotografia, vídeo e marketing para restaurantes · <Link className="underline" href="/privacidade">Privacidade</Link></p>
      </div>
    </main>
  );
}
