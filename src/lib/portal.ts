import "server-only";
import { redirect } from "next/navigation";
import { getUsuario } from "./auth";

/** Login de cliente com restaurante vinculado. A equipe vê o portal só por dentro da ficha do cliente. */
export async function exigirCliente() {
  const usuario = await getUsuario();
  if (usuario.perfil !== "cliente") redirect("/hoje");
  if (!usuario.cliente_id) redirect("/login?erro=sem-restaurante");
  return { ...usuario, cliente_id: usuario.cliente_id };
}
