import type { Metadata } from "next";
import Image from "next/image";
import { getUsuario } from "@/lib/auth";
import { sair } from "../login/actions";

export const metadata: Metadata = { title: "Área do cliente" };

// A área do cliente completa (calendário, aprovação, relatórios) chega no passo 3.
export default async function Portal() {
  const usuario = await getUsuario();
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <Image src="/marca/logo-umami-estudio.png" alt="Umami Estúdio Criativo" width={200} height={61} />
      <div className="cartao mt-8">
        <h1 className="text-xl font-extrabold">Olá{usuario.nome ? `, ${usuario.nome}` : ""}!</h1>
        <p className="mt-2 text-cinza">Sua área do cliente está sendo preparada. Em breve você verá aqui o calendário de conteúdo, as artes para aprovar e os relatórios mensais.</p>
        <form action={sair} className="mt-6"><button className="btn-secundario">Sair</button></form>
      </div>
    </main>
  );
}
