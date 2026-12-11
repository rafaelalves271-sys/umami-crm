import type { Metadata } from "next";
import { RecuperarAcesso } from "../RecuperarAcesso";

export const metadata: Metadata = { title: "Área do aluno", robots: { index: false, follow: false } };

export default function Acesso() {
  return (
    <main className="px-5 py-16">
      <div className="cartao mx-auto max-w-md space-y-4 p-8">
        <h1 className="text-2xl font-extrabold">Área do aluno</h1>
        <p className="text-cinza">
          Sua área do aluno abre por um link pessoal que enviamos por e-mail depois da compra. Perdeu o e-mail? Informe o endereço usado e mandamos de novo.
        </p>
        <RecuperarAcesso />
      </div>
    </main>
  );
}
