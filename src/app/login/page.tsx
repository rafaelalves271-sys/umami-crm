import type { Metadata } from "next";
import { TelaMarca } from "@/components/Marca";
import { FormLogin } from "./FormLogin";

export const metadata: Metadata = { title: "Entrar" };

const ERROS: Record<string, string> = {
  perfil: "Seu login funcionou, mas o perfil não foi encontrado. Fale com o administrador.",
  "sem-restaurante": "Seu login ainda não está ligado a um restaurante. Peça para a Umami vincular sua conta.",
  "cliente-inativo": "O acesso a esta área do cliente está desativado. Fale com a Umami se precisar entrar.",
  link: "O link expirou ou já foi usado. Peça um novo em \"Esqueci minha senha\".",
};

export default async function Login({ searchParams }: PageProps<"/login">) {
  const { erro } = await searchParams;
  const aviso = typeof erro === "string" ? ERROS[erro] : undefined;
  return (
    <TelaMarca titulo="Entrar">
      {aviso && <p className="mb-4 rounded-xl bg-vermelho/10 px-3 py-2 text-sm text-vermelho">{aviso}</p>}
      <FormLogin />
    </TelaMarca>
  );
}
