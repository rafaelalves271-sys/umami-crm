import type { Metadata } from "next";
import Link from "next/link";
import { exigirCliente } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";
import { LISTA_BRIEFINGS } from "@/lib/briefings";
import { formatarData } from "@/lib/rotulos";

export const metadata: Metadata = { title: "Briefings" };

export default async function BriefingsPortal() {
  await exigirCliente();
  const supabase = await createClient();
  const { data } = await supabase.from("briefings").select("tipo, created_at").order("created_at", { ascending: false });
  const ultimo = (tipo: string) => (data ?? []).find((b) => b.tipo === tipo)?.created_at as string | undefined;

  return (
    <div>
      <h1 className="text-2xl font-extrabold">Briefings</h1>
      <p className="mb-6 text-cinza">Suas respostas ajudam a Umami a criar conteúdo com a cara do seu restaurante.</p>
      <ul className="grid gap-4 md:grid-cols-2">
        {LISTA_BRIEFINGS.map((b) => {
          const enviado = ultimo(b.tipo);
          return (
            <li key={b.tipo}>
              <Link href={`/portal/briefings/${b.slug}`} className="cartao block h-full p-5 hover:border-vermelho">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-lg font-extrabold">{b.nome}</p>
                  {enviado ? <span className="selo bg-verde text-white">Enviado</span> : <span className="selo bg-vermelho/10 text-vermelho">A preencher</span>}
                </div>
                <p className="mt-1 text-sm">{b.resumo}</p>
                {enviado && <p className="mt-2 text-xs text-cinza">Último envio em {formatarData(enviado, true)}</p>}
                <span className="btn-primario mt-4">{enviado ? "Ver e atualizar" : "Preencher"}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
