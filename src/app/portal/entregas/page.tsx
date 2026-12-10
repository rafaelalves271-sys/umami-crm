import type { Metadata } from "next";
import { exigirCliente } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";
import { formatarTamanho, linksAssinados } from "@/lib/arquivos";
import { formatarData } from "@/lib/rotulos";
import type { Entrega } from "@/lib/tipos";
import { ConvitePlanoMensal } from "./ConvitePlanoMensal";

export const metadata: Metadata = { title: "Entregas" };

export default async function EntregasPortal() {
  const usuario = await exigirCliente();
  const supabase = await createClient();
  const [{ data }, { data: cliente }] = await Promise.all([
    supabase.from("entregas").select("*, arquivos:entrega_arquivos(*)").order("created_at", { ascending: false }),
    supabase.from("clientes").select("avulso").eq("id", usuario.cliente_id).maybeSingle(),
  ]);
  const entregas = (data ?? []) as Entrega[];
  const caminhos = entregas.flatMap((e) => e.arquivos.map((a) => a.arquivo_path));
  const [baixar, ver] = await Promise.all([linksAssinados("entregas", caminhos, true), linksAssinados("entregas", caminhos)]);

  return (
    <div>
      <h1 className="text-2xl font-extrabold">Fotos e vídeos</h1>
      <p className="mb-6 text-cinza">Material final produzido pela Umami. Abra a pasta no Google Drive para ver e baixar tudo.</p>
      {entregas.length === 0 ? (
        <p className="cartao text-cinza">Nenhuma entrega ainda.</p>
      ) : (
        <div className="space-y-6">
          {entregas.map((e) => (
            <section key={e.id} className="cartao p-4">
              <p className="text-lg font-extrabold">{e.titulo}</p>
              <p className="text-xs text-cinza">{formatarData(e.created_at)}</p>
              {e.descricao && <p className="mt-1 text-sm whitespace-pre-line">{e.descricao}</p>}
              {e.link_externo && (
                <a className="btn-primario mt-3" href={e.link_externo} target="_blank" rel="noreferrer">Abrir no Google Drive</a>
              )}
              {e.arquivos.length > 0 && (
                <ul className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
                  {[...e.arquivos].sort((a, b) => a.nome.localeCompare(b.nome)).map((a) => {
                    const imagem = a.tipo?.startsWith("image/");
                    const video = a.tipo?.startsWith("video/");
                    return (
                      <li key={a.id} className="overflow-hidden rounded-xl border border-linha bg-marfim/40">
                        <div className="flex aspect-square items-center justify-center bg-marfim-escuro">
                          {imagem && ver[a.arquivo_path] ? (
                            // eslint-disable-next-line @next/next/no-img-element -- link assinado e temporário do Storage
                            <img src={ver[a.arquivo_path]} alt={a.nome} loading="lazy" className="h-full w-full object-cover" />
                          ) : video && ver[a.arquivo_path] ? (
                            <video src={ver[a.arquivo_path]} preload="metadata" muted playsInline className="h-full w-full object-cover" />
                          ) : (
                            <span className="text-xs font-bold text-cinza uppercase">{a.nome.split(".").pop()}</span>
                          )}
                        </div>
                        <div className="p-2">
                          <p className="truncate text-xs font-bold" title={a.nome}>{a.nome}</p>
                          <div className="mt-1 flex items-center justify-between">
                            <span className="text-xs text-cinza">{formatarTamanho(a.tamanho)}</span>
                            {baixar[a.arquivo_path] && <a className="text-xs font-bold text-vermelho underline" href={baixar[a.arquivo_path]}>Baixar</a>}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
      {cliente?.avulso && entregas.length > 0 && <div className="mt-8"><ConvitePlanoMensal /></div>}
    </div>
  );
}
