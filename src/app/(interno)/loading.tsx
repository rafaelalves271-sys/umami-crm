// Aparece na hora do clique, enquanto a próxima tela carrega.
export default function Carregando() {
  return (
    <div className="mx-auto max-w-4xl animate-pulse" aria-busy="true" aria-label="Carregando">
      <div className="mb-6 h-8 w-48 rounded-xl bg-marfim-escuro" />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-20 rounded-2xl bg-marfim-escuro" />
        ))}
      </div>
      <div className="space-y-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-14 rounded-2xl bg-marfim-escuro/70" />
        ))}
      </div>
    </div>
  );
}
