import { FormAcao } from "@/components/FormAcao";

const BENEFICIOS = [
  "Fotos e vídeos novos todo mês, sem precisar agendar do zero",
  "Posts, artes e legendas prontos, com aprovação pelo celular",
  "Calendário do mês e relatório de resultados aqui na área do cliente",
];

/** Convite para cliente de sessão avulsa conhecer o plano mensal. */
export function ConvitePlanoMensal({
  acao,
  token,
}: {
  acao: (estado: { erro?: string; ok?: string } | undefined, f: FormData) => Promise<{ erro?: string; ok?: string } | undefined>;
  /** Link público da entrega, quando o cliente não está logado. */
  token?: string;
}) {
  return (
    <section className="rounded-2xl bg-preto p-6 text-marfim">
      <p className="text-sm font-bold tracking-widest text-marfim/70 uppercase">Gostou do resultado?</p>
      <h2 className="mt-1 text-2xl font-extrabold">Tenha isso todo mês no seu restaurante</h2>
      <ul className="mt-3 space-y-1 text-sm text-marfim/90">
        {BENEFICIOS.map((b) => (
          <li key={b}>✓ {b}</li>
        ))}
      </ul>
      <div className="mt-4 rounded-xl bg-marfim p-4 text-preto">
        <FormAcao acao={acao} botao="Quero conhecer o plano mensal">
          {token && <input type="hidden" name="token" value={token} />}
          <div>
            <label className="rotulo" htmlFor="recado">Quer deixar um recado? (opcional)</label>
            <textarea className="campo min-h-16" id="recado" name="recado" placeholder="Melhor horário para conversar, o que você mais precisa…" />
          </div>
        </FormAcao>
      </div>
    </section>
  );
}
