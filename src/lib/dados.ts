import "server-only";
import { createClient } from "./supabase/server";

/** Membros da equipe (admin + equipe) para listas de responsável. */
export async function listarEquipe() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, nome, email")
    .in("perfil", ["admin", "equipe"])
    .order("nome");
  return (data ?? []).map((p) => ({ id: p.id as string, nome: (p.nome as string) || (p.email as string) }));
}
