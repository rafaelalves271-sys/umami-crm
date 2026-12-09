import type { Metadata } from "next";
import { TelaMarca } from "@/components/Marca";
import { FormLogin } from "./FormLogin";

export const metadata: Metadata = { title: "Entrar" };

export default function Login() {
  return (
    <TelaMarca titulo="Entrar">
      <FormLogin />
    </TelaMarca>
  );
}
