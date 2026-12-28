"use server";

import { revalidatePath } from "next/cache";
import { exigirEquipe } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Estado } from "./actions";

const txt = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || null;

/** Cria a sessão de captação ou, se vier com id, salva a edição. */
export async function salvarSessao(_: Estado, f: FormData): Promise<Estado> {
  const usuario = await exigirEquipe();
  const id = txt(f, "id");
  const data = txt(f, "data");
  const inicio = txt(f, "inicio");
  const fim = txt(f, "fim");
  const titulo = txt(f, "titulo");
  const cliente_id = txt(f, "cliente_id");
  if (!data) return { erro: "Escolha o dia da sessão." };
  if (!cliente_id && !titulo) return { erro: "Escolha o cliente ou escreva o que vai ser captado." };
  if (fim && !inicio) return { erro: "Informe também a hora de início." };
  if (inicio && fim && fim.slice(0, 5) <= inicio.slice(0, 5)) return { erro: "O fim precisa ser depois do início." };
  const dados = {
    titulo,
    data,
    inicio,
    fim,
    local: txt(f, "local"),
    observacoes: txt(f, "observacoes"),
    cliente_id,
    responsavel_id: txt(f, "responsavel_id") ?? usuario.id,
  };
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("sessoes").update(dados).eq("id", id)
    : await supabase.from("sessoes").insert(dados);
  if (error) return { erro: "Não foi possível salvar a sessão." };
  revalidatePath("/agenda");
  return { ok: id ? "Sessão salva." : "Sessão adicionada." };
}

export async function excluirSessao(id: string): Promise<Estado> {
  await exigirEquipe();
  const supabase = await createClient();
  const { error } = await supabase.from("sessoes").delete().eq("id", id);
  if (error) return { erro: "Não foi possível excluir a sessão." };
  revalidatePath("/agenda");
}
