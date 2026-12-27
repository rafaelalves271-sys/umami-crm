"use server";

import { revalidatePath } from "next/cache";
import { exigirEquipe } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { hojeIsoData } from "@/lib/rotulos";
import type { Estado } from "./actions";

const txt = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || null;

function revalidar() {
  revalidatePath("/tarefas");
  revalidatePath("/hoje");
}

/** Cria a tarefa do dia ou, se vier com id, salva a edição. */
export async function salvarTarefaDia(_: Estado, f: FormData): Promise<Estado> {
  const usuario = await exigirEquipe();
  const id = txt(f, "id");
  const descricao = txt(f, "descricao");
  if (!descricao) return { erro: "Escreva o que precisa ser feito." };
  const dados = {
    descricao,
    data: txt(f, "data") ?? hojeIsoData(),
    cliente_id: txt(f, "cliente_id"),
    responsavel_id: txt(f, "responsavel_id") ?? usuario.id,
  };
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("tarefas_dia").update(dados).eq("id", id)
    : await supabase.from("tarefas_dia").insert(dados);
  if (error) return { erro: "Não foi possível salvar a tarefa." };
  revalidar();
  return { ok: id ? "Tarefa salva." : "Tarefa adicionada." };
}

export async function alternarTarefaDia(id: string, concluida: boolean) {
  await exigirEquipe();
  const supabase = await createClient();
  await supabase.from("tarefas_dia").update({ concluida_em: concluida ? new Date().toISOString() : null }).eq("id", id);
  revalidar();
}

export async function excluirTarefaDia(id: string) {
  await exigirEquipe();
  const supabase = await createClient();
  await supabase.from("tarefas_dia").delete().eq("id", id);
  revalidar();
}
