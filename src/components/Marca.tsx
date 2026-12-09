import Image from "next/image";

export function TelaMarca({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Image src="/marca/logo-umami-estudio.png" alt="Umami Estúdio Criativo" width={240} height={73} priority draggable={false} className="select-none" />
        </div>
        <div className="cartao">
          <h1 className="mb-4 text-lg font-extrabold">{titulo}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}

export function Mensagem({ estado }: { estado: { erro?: string; ok?: string } | undefined }) {
  if (estado?.erro) return <p className="rounded-xl bg-vermelho/10 px-3 py-2 text-sm text-vermelho">{estado.erro}</p>;
  if (estado?.ok) return <p className="rounded-xl bg-verde/15 px-3 py-2 text-sm text-preto">{estado.ok}</p>;
  return null;
}
