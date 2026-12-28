import "server-only";
import { cache } from "react";
import { createClient } from "./supabase/server";
import type { Cliente } from "./tipos";

/** Membros da equipe (admin + equipe) para listas de responsável. */
export const listarEquipe = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, nome, email")
    .in("perfil", ["admin", "equipe"])
    .order("nome");
  return (data ?? []).map((p) => ({ id: p.id as string, nome: (p.nome as string) || (p.email as string) }));
});

/** Clientes para o campo Cliente de tarefas e sessões. */
export function opcoesCliente(clientes: Cliente[]) {
  // Avulsos entram mesmo inativos: ficam desativados entre um trabalho e outro. Mensais, só os não encerrados.
  return clientes
    .filter((c) => !c.anonimizado_em && (c.avulso || c.status !== "encerrado"))
    .map((c) => ({ id: c.id, nome: c.status === "encerrado" ? `${c.nome} (inativo)` : c.nome, avulso: c.avulso }));
}
