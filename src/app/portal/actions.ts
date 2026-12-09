"use server";

import { revalidatePath } from "next/cache";
import { exigirCliente } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";

type Estado = { erro?: string; ok?: string } | undefined;

export async function decidirArte(_: Estado, f: FormData): Promise<Estado> {
  await exigirCliente();
  const versaoId = String(f.get("versao_id") ?? "");
  const decisao = String(f.get("decisao") ?? "");
  const comentario = String(f.get("comentario") ?? "").trim();
  if (decisao !== "aprovada" && decisao !== "ajuste") return { erro: "Escolha aprovar ou pedir ajuste." };
  if (decisao === "ajuste" && !comentario) return { erro: "Conte o que precisa mudar." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("decidir_arte", { p_versao_id: versaoId, p_decisao: decisao, p_comentario: comentario || null });
  if (error) return { erro: "Não foi possível registrar. Atualize a página e tente de novo." };
  revalidatePath("/portal", "layout");
  return { ok: decisao === "aprovada" ? "Arte aprovada. Obrigado!" : "Pedido de ajuste enviado para a equipe." };
}

export async function abrirSolicitacao(_: Estado, f: FormData): Promise<Estado> {
  const usuario = await exigirCliente();
  const titulo = String(f.get("titulo") ?? "").trim();
  if (!titulo) return { erro: "Diga o que você precisa." };
  const supabase = await createClient();
  const { error } = await supabase.from("solicitacoes").insert({
    cliente_id: usuario.cliente_id,
    titulo,
    descricao: String(f.get("descricao") ?? "").trim() || null,
    status: "aberta",
  });
  if (error) return { erro: "Não foi possível enviar." };
  revalidatePath("/portal", "layout");
  return { ok: "Pedido enviado. A equipe da Umami vai responder em breve." };
}
