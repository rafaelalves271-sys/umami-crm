import Link from "next/link";
import { formatarMoeda } from "@/lib/rotulos";
import { gratuito, urlCapa, type ProdutoCurso } from "@/lib/cursos";

/** Capa do e-book: a imagem enviada no CRM ou, sem imagem, uma capa com o número e o título. */
export function Capa({ produto, className = "", mini = false }: { produto: Pick<ProdutoCurso, "titulo" | "numero" | "capa_path" | "tipo" | "linha">; className?: string; mini?: boolean }) {
  const url = urlCapa(produto.capa_path);
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={`Capa de ${produto.titulo}`} className={`aspect-[3/4] w-full rounded-2xl object-cover shadow-sm ${className}`} loading="lazy" />;
  }
  if (mini) {
    return (
      <div className={`relative flex aspect-[3/4] w-full items-end overflow-hidden rounded-xl bg-preto p-2 ${className}`}>
        <div className="absolute -top-4 -right-4 size-10 rounded-full bg-vermelho" aria-hidden="true" />
        <span className="relative text-lg font-extrabold text-vermelho">{produto.numero ?? "u"}</span>
      </div>
    );
  }
  return (
    <div className={`relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-2xl bg-preto p-5 text-marfim shadow-sm ${className}`}>
      <div className="absolute -top-10 -right-10 size-32 rounded-full bg-vermelho" aria-hidden="true" />
      <p className="relative text-xs font-bold tracking-widest text-marfim/60 uppercase">
        {produto.tipo === "hotmart" ? "Curso completo" : produto.tipo === "pacote" ? "Coleção" : (produto.linha ?? "E-book")}
      </p>
      <div className="relative">
        {produto.numero && <p className="text-5xl font-extrabold text-vermelho">{produto.numero}</p>}
        <p className="mt-2 text-xl leading-tight font-extrabold">{produto.titulo}</p>
        <p className="mt-4 text-xs font-bold tracking-wide text-marfim/50">umami estúdio criativo</p>
      </div>
    </div>
  );
}

export function Preco({ produto, grande = false }: { produto: Pick<ProdutoCurso, "preco" | "preco_de" | "tipo">; grande?: boolean }) {
  if (gratuito(produto)) return <span className={`font-extrabold text-verde ${grande ? "text-3xl" : "text-lg"}`}>Grátis</span>;
  if (produto.tipo === "hotmart" && Number(produto.preco) === 0) return null;
  return (
    <span className="flex items-baseline gap-2">
      {produto.preco_de != null && Number(produto.preco_de) > Number(produto.preco) && (
        <s className={`text-cinza ${grande ? "text-lg" : "text-sm"}`}>{formatarMoeda(Number(produto.preco_de))}</s>
      )}
      <span className={`font-extrabold ${grande ? "text-3xl" : "text-lg"}`}>{formatarMoeda(Number(produto.preco))}</span>
    </span>
  );
}

export function CartaoProduto({ produto }: { produto: ProdutoCurso }) {
  const acao = produto.tipo === "hotmart" ? "Conhecer o curso" : gratuito(produto) ? "Baixar grátis" : "Quero este";
  return (
    <Link href={`/cursos/${produto.slug}`} className="group flex flex-col gap-3">
      <div className="transition-transform group-hover:-translate-y-1">
        <Capa produto={produto} />
      </div>
      <div className="flex-1">
        <h3 className="leading-snug font-extrabold">{produto.titulo}</h3>
        {produto.subtitulo && <p className="mt-1 line-clamp-2 text-sm text-cinza">{produto.subtitulo}</p>}
      </div>
      <div className="flex items-center justify-between gap-2">
        <Preco produto={produto} />
        <span className="text-sm font-bold text-vermelho group-hover:underline">{acao} →</span>
      </div>
    </Link>
  );
}

export function CamposAntiRobo({ inicio }: { inicio: string }) {
  return (
    <>
      <input type="hidden" name="inicio" value={inicio} />
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 overflow-hidden">
        <label htmlFor="site_empresa">Não preencha este campo</label>
        <input id="site_empresa" name="site_empresa" tabIndex={-1} autoComplete="off" />
      </div>
    </>
  );
}
