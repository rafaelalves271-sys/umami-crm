import "server-only";
import { redirect } from "next/navigation";
import { getUsuario } from "./auth";
import { createClient } from "./supabase/server";

/** Login de cliente com restaurante vinculado e ativo. A equipe vê o portal só por dentro da ficha do cliente. */
export async function exigirCliente() {
  const usuario = await getUsuario();
  if (usuario.perfil !== "cliente") redirect("/hoje");
  if (!usuario.cliente_id) redirect("/login?erro=sem-restaurante");
  // Cliente inativo perde o acesso. Com o SQL cliente_inativo.sql aplicado, o
  // banco já esconde o restaurante (a consulta volta vazia); sem ele, o status decide.
  const supabase = await createClient();
  const { data: cliente } = await supabase.from("clientes").select("status").eq("id", usuario.cliente_id).maybeSingle();
  if (!cliente || cliente.status === "encerrado") redirect("/login?erro=cliente-inativo");
  return { ...usuario, cliente_id: usuario.cliente_id };
}
