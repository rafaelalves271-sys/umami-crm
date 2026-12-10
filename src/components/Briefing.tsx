import type { DefinicaoBriefing, Pergunta, Respostas } from "@/lib/briefings";
import { formatarData } from "@/lib/rotulos";

/** Campos do formulário de briefing, já preenchidos com as respostas anteriores. */
export function CamposBriefing({ def, anteriores }: { def: DefinicaoBriefing; anteriores?: Respostas }) {
  return (
    <div className="space-y-6">
      {def.secoes.map((s) => (
        <fieldset key={s.titulo} className="cartao space-y-4 p-4">
          <legend className="sr-only">{s.titulo}</legend>
          <h2 className="font-extrabold">{s.titulo}</h2>
          {s.descricao && <p className="text-sm text-cinza">{s.descricao}</p>}
          {s.perguntas.map((p) => (
            <CampoPergunta key={p.id} p={p} valor={anteriores?.[p.id]} />
          ))}
        </fieldset>
      ))}
    </div>
  );
}

function CampoPergunta({ p, valor }: { p: Pergunta; valor?: string | string[] }) {
  const texto = typeof valor === "string" ? valor : "";
  const rotulo = (
    <>
      {p.rotulo}
      {p.obrigatoria && <span className="text-vermelho"> *</span>}
    </>
  );
  const ajuda = p.ajuda && <p className="mt-1 text-xs text-cinza">{p.ajuda}</p>;

  if (p.tipo === "multipla" || p.tipo === "opcao") {
    const marcadas = Array.isArray(valor) ? valor : texto ? [texto] : [];
    return (
      <div>
        <p className="rotulo">{rotulo}</p>
        <div className="flex flex-wrap gap-2">
          {p.opcoes?.map((o) => (
            <label key={o} className="flex cursor-pointer items-center gap-2 rounded-full border border-linha bg-white px-3 py-1.5 text-sm has-checked:border-vermelho has-checked:bg-vermelho/10">
              <input
                type={p.tipo === "multipla" ? "checkbox" : "radio"}
                name={p.id}
                value={o}
                defaultChecked={marcadas.includes(o)}
                className="accent-vermelho"
              />
              {o}
            </label>
          ))}
        </div>
        {ajuda}
      </div>
    );
  }

  return (
    <div>
      <label className="rotulo" htmlFor={p.id}>{rotulo}</label>
      {p.tipo === "texto_longo" ? (
        <textarea className="campo min-h-24" id={p.id} name={p.id} defaultValue={texto} placeholder={p.placeholder} required={p.obrigatoria} />
      ) : (
        <input className="campo" id={p.id} name={p.id} type={p.tipo === "data" ? "date" : "text"} defaultValue={texto} placeholder={p.placeholder} required={p.obrigatoria} />
      )}
      {ajuda}
    </div>
  );
}

/** Respostas de um briefing para leitura (ficha do restaurante e área do cliente). */
const DADOS_PUBLICOS: [string, string][] = [
  ["_restaurante", "Restaurante"],
  ["_contato", "Contato"],
  ["_instagram", "Instagram"],
  ["_cidade", "Cidade"],
];

export function RespostasBriefing({ def, respostas }: { def: DefinicaoBriefing; respostas: Respostas }) {
  const dados = DADOS_PUBLICOS.filter(([id]) => typeof respostas[id] === "string" && respostas[id]);
  return (
    <div className="space-y-5">
      {dados.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-extrabold tracking-wide text-cinza uppercase">Dados informados no link</h3>
          <dl className="space-y-3">
            {dados.map(([id, rotulo]) => (
              <div key={id}>
                <dt className="text-xs font-bold text-cinza">{rotulo}</dt>
                <dd className="text-sm">{respostas[id] as string}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {def.secoes.map((s) => (
        <section key={s.titulo}>
          <h3 className="mb-2 text-sm font-extrabold tracking-wide text-cinza uppercase">{s.titulo}</h3>
          <dl className="space-y-3">
            {s.perguntas.map((p) => {
              const v = respostas[p.id];
              return (
                <div key={p.id}>
                  <dt className="text-xs font-bold text-cinza">{p.rotulo}</dt>
                  <dd className="text-sm whitespace-pre-line">
                    {!v || (Array.isArray(v) && v.length === 0) ? (
                      <span className="text-cinza/70">Não respondido</span>
                    ) : Array.isArray(v) ? (
                      <span className="flex flex-wrap gap-1">{v.map((o) => <span key={o} className="selo bg-marfim-escuro">{o}</span>)}</span>
                    ) : p.tipo === "data" ? (
                      formatarData(v)
                    ) : (
                      v
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      ))}
    </div>
  );
}
