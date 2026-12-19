import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { lerPagina } from "@/lib/cursos";

export const metadata: Metadata = {
  title: { default: "Cursos e e-books · Umami Estúdio Criativo", template: "%s · Umami Cursos" },
  description: "E-books e cursos de fotografia e marketing para gastronomia, da Umami Estúdio Criativo.",
};

// Lê os textos e o WhatsApp do banco a cada visita (mudanças no CRM aparecem na hora)
export const dynamic = "force-dynamic";

export default async function LayoutCursos({ children }: LayoutProps<"/cursos">) {
  const pagina = await lerPagina();
  return (
    <div data-vitrine-cursos className="flex min-h-dvh flex-col bg-marfim text-preto">
      <header className="sticky top-0 z-30 border-b border-marfim/10 bg-preto/95 text-marfim backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <Link href="/cursos" className="flex items-center gap-2.5">
            <Image src="/marca/monograma-marfim.png" alt="" width={26} height={33} />
            <span className="text-lg font-extrabold tracking-tight">umami <span className="font-normal text-marfim/60">cursos</span></span>
          </Link>
          <nav className="flex items-center gap-4 text-sm font-bold">
            <Link href="/cursos#catalogo" className="hidden text-marfim/80 hover:text-marfim sm:inline">Catálogo</Link>
            <Link href="/cursos/acesso" className="rounded-full border border-marfim/30 px-3 py-1.5 hover:bg-marfim/10">Área do aluno</Link>
          </nav>
        </div>
      </header>
      <div className="flex-1">{children}</div>
      <footer className="bg-preto px-5 py-10 text-sm text-marfim/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <Image src="/marca/logo-branco.png" alt="Umami Estúdio Criativo, audiovisual e marketing gastronômico" width={200} height={77} className="mb-4 h-auto w-48" />
            <p>Fotografia, vídeo e marketing para gastronomia.</p>
          </div>
          <nav className="flex flex-wrap gap-x-5 gap-y-2">
            {pagina.whatsapp && <a href={`https://wa.me/${pagina.whatsapp}`} className="hover:text-marfim">WhatsApp</a>}
            {pagina.instagram && <a href={`https://instagram.com/${pagina.instagram.replace(/^@/, "")}`} className="hover:text-marfim">Instagram</a>}
            <Link href="/cursos/acesso" className="hover:text-marfim">Área do aluno</Link>
            <Link href="/cursos/reembolso" className="hover:text-marfim">Termos e reembolso</Link>
            <Link href="/cursos/privacidade" className="hover:text-marfim">Privacidade</Link>
          </nav>
        </div>
        <p className="mx-auto mt-8 max-w-6xl text-xs text-marfim/40">© {new Date().getFullYear()} Umami Estúdio Criativo</p>
      </footer>
    </div>
  );
}
