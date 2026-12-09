import { redirect } from "next/navigation";
import { getUsuario } from "@/lib/auth";

export default async function Inicio() {
  const usuario = await getUsuario();
  redirect(usuario.perfil === "cliente" ? "/portal" : "/hoje");
}
