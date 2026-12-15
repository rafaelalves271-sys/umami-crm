import { notFound } from "next/navigation";
import { exigirAdmin } from "@/lib/auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { exportarDadosCliente, registrarAuditoria } from "@/lib/privacidade-servidor";
import { baixarJson } from "@/lib/download";

/** Exporta todos os dados de um cliente (pedido de acesso/portabilidade da LGPD). Só administrador. */
export async function GET(_: Request, ctx: RouteContext<"/clientes/[id]/exportar">) {
  await exigirAdmin();
  const { id } = await ctx.params;
  const supabase = await createClient();
  const { data: cliente } = await supabase.from("clientes").select("id, nome").eq("id", id).maybeSingle();
  if (!cliente) notFound();
  const dados = await exportarDadosCliente(createAdminClient(), id);
  await registrarAuditoria(supabase, "exportacao", "clientes", id, "Exportação de dados do cliente pela ficha");
  return baixarJson(dados, `dados-${String(cliente.nome).toLowerCase()}-${new Date().toISOString().slice(0, 10)}.json`);
}
