import { ehVideo } from "@/lib/rotulos";

export function VisualizarArte({ url, caminho, titulo }: { url?: string; caminho: string; titulo: string }) {
  if (!url) return <div className="flex aspect-square items-center justify-center rounded-2xl bg-marfim-escuro text-sm text-cinza">Arquivo indisponível</div>;
  if (ehVideo(caminho)) {
    return <video src={url} controls playsInline className="max-h-[70vh] w-full rounded-2xl bg-preto" />;
  }
  if (/\.pdf$/i.test(caminho)) {
    return <a href={url} target="_blank" rel="noreferrer" className="btn-secundario">Abrir arquivo PDF</a>;
  }
  // eslint-disable-next-line @next/next/no-img-element -- link assinado e temporário do Storage
  return <img src={url} alt={titulo} className="max-h-[70vh] w-full rounded-2xl object-contain bg-white" />;
}
