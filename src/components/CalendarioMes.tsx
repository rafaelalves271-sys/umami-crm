import Link from "next/link";
import { FORMATOS, STATUS_POST, deslocarMes, limitesMes, nomeMes } from "@/lib/rotulos";
import type { Post } from "@/lib/tipos";

type PostCal = Pick<Post, "id" | "data_publicacao" | "formato" | "titulo" | "status"> & { rotulo?: string };

const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

/** Grade mensal de posts. `base` é a URL da página (o mês vai em ?mes=); `linkPost` monta o link de cada post. */
export function CalendarioMes({
  mes,
  posts,
  base,
  linkPost,
  hoje,
  datas = {},
}: {
  mes: string;
  posts: PostCal[];
  base: string;
  linkPost: (p: PostCal) => string;
  hoje: string;
  datas?: Record<string, string>;
}) {
  const { inicio, fim } = limitesMes(mes);
  const primeiroDiaSemana = new Date(`${inicio}T12:00:00Z`).getUTCDay();
  const totalDias = Number(fim.slice(8));
  const celulas: (string | null)[] = [
    ...Array.from({ length: primeiroDiaSemana }, () => null),
    ...Array.from({ length: totalDias }, (_, i) => `${mes}-${String(i + 1).padStart(2, "0")}`),
  ];
  while (celulas.length % 7) celulas.push(null);
  const sep = base.includes("?") ? "&" : "?";

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <Link className="btn-secundario" href={`${base}${sep}mes=${deslocarMes(mes, -1)}`}>←</Link>
        <h2 className="text-lg font-extrabold capitalize">{nomeMes(mes)}</h2>
        <Link className="btn-secundario" href={`${base}${sep}mes=${deslocarMes(mes, 1)}`}>→</Link>
      </div>

      {/* Grade no computador */}
      <div className="hidden overflow-hidden rounded-2xl border border-linha bg-white md:block">
        <div className="grid grid-cols-7 border-b border-linha text-center text-xs font-bold tracking-wide text-cinza uppercase">
          {DIAS.map((d) => <div key={d} className="py-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {celulas.map((dia, i) => {
            const doDia = dia ? posts.filter((p) => p.data_publicacao === dia) : [];
            return (
              <div key={i} className={`min-h-28 border-r border-b border-linha p-1.5 ${dia ? "" : "bg-marfim/50"} ${i % 7 === 6 ? "border-r-0" : ""}`}>
                {dia && (
                  <>
                    <p className={`mb-1 text-xs font-bold ${dia === hoje ? "inline-block rounded-full bg-vermelho px-1.5 text-marfim" : "text-cinza"}`}>
                      {Number(dia.slice(8))}
                      {datas[dia] && <span className="ml-1 font-normal text-vermelho">{datas[dia]}</span>}
                    </p>
                    <div className="space-y-1">
                      {doDia.map((p) => (
                        <Link key={p.id} href={linkPost(p)} className={`block truncate rounded-lg px-1.5 py-1 text-xs font-bold ${STATUS_POST[p.status].classe}`} title={`${p.titulo} · ${STATUS_POST[p.status].nome}`}>
                          {p.rotulo ? `${p.rotulo}: ` : ""}{p.titulo}
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Lista no celular */}
      <ul className="space-y-2 md:hidden">
        {posts.length === 0 && <p className="text-sm text-cinza">Nenhum post neste mês.</p>}
        {[...posts].sort((a, b) => a.data_publicacao.localeCompare(b.data_publicacao)).map((p) => (
          <li key={p.id}>
            <Link href={linkPost(p)} className="cartao flex items-center gap-3 p-3">
              <div className="w-10 text-center">
                <p className="text-lg leading-none font-extrabold">{Number(p.data_publicacao.slice(8))}</p>
                <p className="text-xs text-cinza">{DIAS[new Date(`${p.data_publicacao}T12:00:00Z`).getUTCDay()]}</p>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{p.rotulo ? `${p.rotulo}: ` : ""}{p.titulo}</p>
                <p className="text-xs text-cinza">{FORMATOS[p.formato]}</p>
              </div>
              <span className={`selo ${STATUS_POST[p.status].classe}`}>{STATUS_POST[p.status].nome}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        {Object.values(STATUS_POST).map((s) => <span key={s.nome} className={`selo ${s.classe}`}>{s.nome}</span>)}
      </div>
    </div>
  );
}

/** Datas comemorativas de gastronomia (mês-dia). */
export const DATAS_GASTRONOMIA: Record<string, string> = {
  "03-25": "Dia do Waffle",
  "05-28": "Dia do Hambúrguer",
  "06-12": "Dia dos Namorados",
  "06-18": "Dia do Sushi",
  "07-07": "Dia do Chocolate",
  "07-10": "Dia da Pizza",
  "10-01": "Dia Mundial do Café",
  "10-16": "Dia Mundial da Alimentação",
  "12-24": "Véspera de Natal",
  "12-31": "Réveillon",
};

export function datasDoMes(mes: string) {
  const m = mes.slice(5, 7);
  return Object.fromEntries(
    Object.entries(DATAS_GASTRONOMIA)
      .filter(([md]) => md.startsWith(`${m}-`))
      .map(([md, nome]) => [`${mes.slice(0, 4)}-${md}`, nome]),
  );
}
