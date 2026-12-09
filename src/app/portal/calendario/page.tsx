import type { Metadata } from "next";
import { exigirCliente } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";
import { hojeIsoData, lerMes, limitesMes } from "@/lib/rotulos";
import type { Post } from "@/lib/tipos";
import { CalendarioMes, datasDoMes } from "@/components/CalendarioMes";

export const metadata: Metadata = { title: "Calendário" };

export default async function CalendarioPortal({ searchParams }: PageProps<"/portal/calendario">) {
  await exigirCliente();
  const mes = lerMes((await searchParams).mes);
  const { inicio, fim } = limitesMes(mes);
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select("id, data_publicacao, formato, titulo, status")
    .gte("data_publicacao", inicio)
    .lte("data_publicacao", fim)
    .order("data_publicacao");
  return (
    <div>
      <h1 className="mb-4 text-2xl font-extrabold">Calendário de conteúdo</h1>
      <CalendarioMes
        mes={mes}
        posts={(data ?? []) as Pick<Post, "id" | "data_publicacao" | "formato" | "titulo" | "status">[]}
        base="/portal/calendario"
        linkPost={(p) => `/portal/posts/${p.id}`}
        hoje={hojeIsoData()}
        datas={datasDoMes(mes)}
      />
    </div>
  );
}
