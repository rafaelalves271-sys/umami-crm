import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Usuario } from "./tipos";

/** Usuário logado + perfil. Redireciona para o login se não houver sessão. */
export const getUsuario = cache(async (): Promise<Usuario> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: perfil, error } = await supabase
    .from("profiles")
    .select("id, nome, email, perfil, cliente_id")
    .eq("id", user.id)
    .maybeSingle();
  if (error) console.error("Erro ao ler o perfil:", error.code, error.message, error.hint);
  if (!perfil) redirect("/login?erro=perfil");
  return perfil as Usuario;
});

export async function exigirEquipe() {
  const usuario = await getUsuario();
  if (usuario.perfil === "cliente") redirect("/portal");
  return usuario;
}

export async function exigirAdmin() {
  const usuario = await getUsuario();
  if (usuario.perfil !== "admin") redirect("/hoje");
  return usuario;
}
