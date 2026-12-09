import type { Metadata } from "next";
import { exigirEquipe } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { hojeIsoData, lerMes, limitesMes } from "@/lib/rotulos";
import type { Post } from "@/lib/tipos";
import { CalendarioMes, datasDoMes } from "@/components/CalendarioMes";

export const metadata: Metadata = { title: "Calendário de produção" };

type Linha = Pick<Post, "id" | "cliente_id" | "data_publicacao" | "formato" | "titulo" | "status"> & { cliente: { nome: string } | null };

export default async function Calendario({ searchParams }: PageProps<"/calendario">) {
  await exigirEquipe();
  const sp = await searchParams;
  const mes = lerMes(sp.mes);
  const cliente = typeof sp.cliente === "string" ? sp.cliente : "";
  const { inicio, fim } = limitesMes(mes);
  const supabase = await createClient();
  let q = supabase
    .from("posts")
    .select("id, cliente_id, data_publicacao, formato, titulo, status, cliente:clientes!posts_cliente_id_fkey(nome)")
    .gte("data_publicacao", inicio)
    .lte("data_publicacao", fim)
    .order("data_publicacao");
  if (cliente) q = q.eq("cliente_id", cliente);
  const [{ data }, { data: clientes }] = await Promise.all([
    q,
    supabase.from("clientes").select("id, nome").eq("status", "ativo").order("nome"),
  ]);
  const posts = ((data ?? []) as unknown as Linha[]).map((p) => ({ ...p, rotulo: p.cliente?.nome }));

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Calendário de produção</h1>
          <p className="text-sm text-cinza">Todos os posts de todos os clientes no mês. Para criar um post, abra a ficha do cliente.</p>
        </div>
        <form className="flex gap-2">
          <input type="hidden" name="mes" value={mes} />
          <select className="campo w-auto" name="cliente" defaultValue={cliente}>
            <option value="">Todos os clientes</option>
            {(clientes ?? []).map((c) => <option key={c.id as string} value={c.id as string}>{c.nome as string}</option>)}
          </select>
          <button className="btn-secundario">Filtrar</button>
        </form>
      </div>
      <CalendarioMes
        mes={mes}
        posts={posts}
        base={`/calendario${cliente ? `?cliente=${cliente}` : ""}`}
        linkPost={(p) => `/clientes/${(p as Linha).cliente_id}/posts/${p.id}`}
        hoje={hojeIsoData()}
        datas={datasDoMes(mes)}
      />
    </div>
  );
}
