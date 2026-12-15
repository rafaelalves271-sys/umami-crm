import Image from "next/image";
import Link from "next/link";

/** Tela para link público vencido: não mostra nenhum dado do cliente. */
export function LinkExpirado({ oQue }: { oQue: string }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-marfim px-4 text-preto">
      <div className="max-w-md space-y-4 text-center">
        <Image src="/marca/monograma-preto.png" alt="Umami Estúdio Criativo" width={56} height={72} className="mx-auto h-14 w-auto" />
        <h1 className="text-2xl font-extrabold">Este link expirou</h1>
        <p>Por segurança, o link {oQue} vale por um tempo limitado. Peça um novo para a equipe da Umami ou entre na área do cliente.</p>
        <p className="text-sm">
          <Link className="font-bold text-vermelho underline" href="/login">Entrar na área do cliente</Link> ·{" "}
          <Link className="underline" href="/privacidade">Política de Privacidade</Link>
        </p>
      </div>
    </main>
  );
}
