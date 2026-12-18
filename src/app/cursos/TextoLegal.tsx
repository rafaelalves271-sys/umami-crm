export function TextoLegal({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <main className="px-5 py-14">
      <article className="mx-auto max-w-2xl space-y-4 leading-relaxed text-cinza [&_h2]:pt-4 [&_h2]:text-lg [&_h2]:font-extrabold [&_h2]:text-preto">
        <h1 className="text-3xl font-extrabold text-preto">{titulo}</h1>
        {children}
      </article>
    </main>
  );
}
