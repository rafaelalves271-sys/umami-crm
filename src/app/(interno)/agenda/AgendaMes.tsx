"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { FormAcao } from "@/components/FormAcao";
import { SelecaoCliente, type OpcaoCliente } from "@/components/SelecaoCliente";
import { celulasDoMes, DIAS_SEMANA, deslocarMes, nomeMes } from "@/lib/rotulos";
import type { Sessao } from "@/lib/tipos";
import { excluirSessao, salvarSessao } from "../agenda-actions";

export type CaptacaoPost = {
  id: string;
  prazo: string;
  concluida_em: string | null;
  responsavel_id: string | null;
  post: { id: string; titulo: string; cliente_id: string; cliente: { nome: string } | null };
};

const hora = (h: string | null) => h?.slice(0, 5) ?? "";
const horario = (s: Sessao) => (s.inicio ? `${hora(s.inicio)}${s.fim ? ` às ${hora(s.fim)}` : ""}` : "Sem horário");
const nome = (s: Sessao) => s.cliente?.nome ?? s.titulo ?? "Sessão";
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Mês com as sessões de captação: grade, lista do mês e um único painel para criar, ver e editar. */
export function AgendaMes({
  mes,
  base,
  hoje,
  sessoes,
  captacoes,
  clientes,
  equipe,
  responsavelPadrao,
}: {
  mes: string;
  base: string;
  hoje: string;
  sessoes: Sessao[];
  captacoes: CaptacaoPost[];
  clientes: OpcaoCliente[];
  equipe: { id: string; nome: string }[];
  responsavelPadrao: string;
}) {
  // n muda a cada abertura para o formulário começar sempre limpo
  const [aberto, setAberto] = useState<{ n: number; data: string; sessao?: Sessao } | null>(null);
  const painel = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (aberto) painel.current?.showModal();
  }, [aberto]);
  const abrir = (data: string, sessao?: Sessao) => setAberto((a) => ({ n: (a?.n ?? 0) + 1, data, sessao }));

  const dias = celulasDoMes(mes);
  const sessoesDe = (dia: string) => sessoes.filter((s) => s.data === dia);
  const captacoesDe = (dia: string) => captacoes.filter((c) => c.prazo === dia);
  const diasOcupados = dias.filter((d): d is string => !!d && (sessoesDe(d).length > 0 || captacoesDe(d).length > 0));
  const nomes = Object.fromEntries(equipe.map((e) => [e.id, e.nome]));
  const varias = equipe.length > 1;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link className="btn-secundario" href={`${base}&mes=${deslocarMes(mes, -1)}`} aria-label="Mês anterior">←</Link>
          <h2 className="min-w-44 text-center text-lg font-extrabold first-letter:uppercase">{nomeMes(mes)}</h2>
          <Link className="btn-secundario" href={`${base}&mes=${deslocarMes(mes, 1)}`} aria-label="Próximo mês">→</Link>
        </div>
        <button type="button" className="btn-primario" onClick={() => abrir(hoje.startsWith(mes) ? hoje : `${mes}-01`)}>+ Nova sessão</button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-linha bg-white">
        <div className="grid grid-cols-7 border-b border-linha text-center text-xs font-bold tracking-wide text-cinza uppercase">
          {DIAS_SEMANA.map((d) => <div key={d} className="py-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {dias.map((dia, i) => {
            if (!dia) return <div key={i} className="border-r border-b border-linha bg-marfim/50 nth-[7n]:border-r-0" />;
            const doDia = sessoesDe(dia);
            const posts = captacoesDe(dia);
            const total = doDia.length + posts.length;
            const numero = Number(dia.slice(8));
            const classeNumero = dia === hoje ? "rounded-full bg-preto px-1.5 text-marfim" : doDia.length ? "text-vermelho" : "text-cinza";
            return (
              <div key={i} className={`relative min-h-14 border-r border-b border-linha p-1.5 nth-[7n]:border-r-0 md:min-h-28 ${doDia.length ? "bg-vermelho/5" : ""}`}>
                {/* O dia inteiro é clicável; as sessões ficam por cima */}
                <button type="button" className="absolute inset-0 hover:bg-marfim-escuro/40" aria-label={`Nova sessão no dia ${numero}`} onClick={() => abrir(dia)} />
                <p className="pointer-events-none relative mb-1 text-xs font-bold"><span className={classeNumero}>{numero}</span></p>
                <div className="relative hidden space-y-1 md:block">
                  {doDia.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      title={[nome(s), horario(s), s.local].filter(Boolean).join(" · ")}
                      className={`block w-full truncate rounded-lg bg-vermelho px-1.5 py-1 text-left text-xs font-bold text-marfim hover:bg-vermelho-escuro ${dia < hoje ? "opacity-60" : ""}`}
                      onClick={() => abrir(dia, s)}
                    >
                      {s.inicio && `${hora(s.inicio)} `}{nome(s)}
                    </button>
                  ))}
                  {posts.map((c) => (
                    <Link
                      key={c.id}
                      href={`/clientes/${c.post.cliente_id}/posts/${c.post.id}`}
                      title={`Captação do post ${c.post.titulo}`}
                      className={`block truncate rounded-lg bg-marfim-escuro px-1.5 py-1 text-xs font-bold ${c.concluida_em ? "line-through opacity-60" : ""}`}
                    >
                      {c.post.cliente?.nome}: {c.post.titulo}
                    </Link>
                  ))}
                </div>
                {/* No celular não cabe o nome: mostra a quantidade e leva ao dia na lista */}
                {total > 0 && (
                  <a
                    href={`#dia-${dia}`}
                    aria-label={`Ver ${plural(total, "captação", "captações")} do dia ${numero}`}
                    className="absolute inset-0 flex items-end justify-center pb-1.5 md:hidden"
                  >
                    <span className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-bold ${doDia.length ? "bg-vermelho text-marfim" : "bg-marfim-escuro"}`}>{total}</span>
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {captacoes.length > 0 && (
        <p className="mt-2 text-xs text-cinza">Em bege: etapas de captação marcadas nos posts, no dia do prazo.</p>
      )}

      <section className="mt-6">
        <h2 className="mb-2 text-sm font-extrabold tracking-wide text-cinza uppercase">
          Captações do mês{sessoes.length > 0 && ` (${plural(sessoes.length, "sessão", "sessões")} em ${plural(new Set(sessoes.map((s) => s.data)).size, "dia", "dias")})`}
        </h2>
        {diasOcupados.length === 0 ? (
          <p className="text-sm text-cinza">Nenhuma captação neste mês.</p>
        ) : (
          <ul className="divide-y divide-linha overflow-hidden rounded-2xl border border-linha bg-white">
            {diasOcupados.map((dia) => (
              <li key={dia} id={`dia-${dia}`} className="flex scroll-mt-4 gap-4 px-4 py-3">
                <div className="w-10 shrink-0 text-center">
                  <p className={`text-lg leading-tight font-extrabold ${dia === hoje ? "text-vermelho" : ""}`}>{Number(dia.slice(8))}</p>
                  <p className="text-xs text-cinza">{DIAS_SEMANA[new Date(`${dia}T12:00:00Z`).getUTCDay()]}</p>
                </div>
                <div className="min-w-0 flex-1 space-y-3">
                  {sessoesDe(dia).map((s) => (
                    <button key={s.id} type="button" className="block w-full text-left" onClick={() => abrir(dia, s)}>
                      <span className="block font-bold break-words hover:underline">{nome(s)}{s.cliente && s.titulo && `: ${s.titulo}`}</span>
                      <span className="block text-sm break-words text-cinza">
                        {[horario(s), s.local, varias && s.responsavel_id && nomes[s.responsavel_id]].filter(Boolean).join(" · ")}
                      </span>
                      {s.observacoes && <span className="block text-sm break-words whitespace-pre-line text-cinza">{s.observacoes}</span>}
                    </button>
                  ))}
                  {captacoesDe(dia).map((c) => (
                    <Link key={c.id} className="block" href={`/clientes/${c.post.cliente_id}/posts/${c.post.id}`}>
                      <span className="block font-bold break-words hover:underline">{c.post.cliente?.nome}: {c.post.titulo}</span>
                      <span className="block text-sm text-cinza">Etapa de captação do post{c.concluida_em ? " · concluída" : ""}</span>
                    </Link>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <dialog ref={painel} aria-labelledby="titulo-sessao" className="m-auto w-full max-w-lg rounded-2xl border border-linha bg-marfim p-0 backdrop:bg-preto/40">
        <div className="flex items-center justify-between border-b border-linha px-5 py-3">
          <h2 id="titulo-sessao" className="font-extrabold">{aberto?.sessao ? "Editar sessão" : "Nova sessão"}</h2>
          <button type="button" onClick={() => painel.current?.close()} className="text-2xl leading-none text-cinza" aria-label="Fechar">×</button>
        </div>
        {aberto && (
          <div key={aberto.n} className="max-h-[75vh] overflow-y-auto p-5">
            <FormAcao acao={salvarSessao} limparAoSalvar={false} fecharDialogo manterNoErro>
              <CamposSessao sessao={aberto.sessao} data={aberto.data} clientes={clientes} equipe={equipe} responsavelPadrao={responsavelPadrao} />
            </FormAcao>
            {aberto.sessao && <BotaoExcluir id={aberto.sessao.id} aoExcluir={() => painel.current?.close()} />}
          </div>
        )}
      </dialog>
    </div>
  );
}

function CamposSessao({
  sessao,
  data,
  clientes,
  equipe,
  responsavelPadrao,
}: {
  sessao?: Sessao;
  data: string;
  clientes: OpcaoCliente[];
  equipe: { id: string; nome: string }[];
  responsavelPadrao: string;
}) {
  return (
    <>
      {sessao && <input type="hidden" name="id" value={sessao.id} />}
      <SelecaoCliente id="sessao-cliente" clientes={clientes} atual={sessao?.cliente} />
      <div>
        <label className="rotulo" htmlFor="sessao-titulo">O que vai ser captado</label>
        <input className="campo" id="sessao-titulo" name="titulo" autoComplete="off" defaultValue={sessao?.titulo ?? ""} placeholder="Ex.: fotos do cardápio novo" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="col-span-2 sm:col-span-1">
          <label className="rotulo" htmlFor="sessao-data">Dia</label>
          <input className="campo" id="sessao-data" name="data" type="date" required defaultValue={data} />
        </div>
        <div>
          <label className="rotulo" htmlFor="sessao-inicio">Início</label>
          <input className="campo" id="sessao-inicio" name="inicio" type="time" defaultValue={hora(sessao?.inicio ?? null)} />
        </div>
        <div>
          <label className="rotulo" htmlFor="sessao-fim">Fim</label>
          <input className="campo" id="sessao-fim" name="fim" type="time" defaultValue={hora(sessao?.fim ?? null)} />
        </div>
      </div>
      <div>
        <label className="rotulo" htmlFor="sessao-local">Local</label>
        <input className="campo" id="sessao-local" name="local" autoComplete="off" defaultValue={sessao?.local ?? ""} />
      </div>
      <div>
        <label className="rotulo" htmlFor="sessao-quem">Quem faz</label>
        <select className="campo" id="sessao-quem" name="responsavel_id" defaultValue={sessao?.responsavel_id ?? responsavelPadrao}>
          {equipe.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
        </select>
      </div>
      <div>
        <label className="rotulo" htmlFor="sessao-obs">Observações</label>
        <textarea className="campo" id="sessao-obs" name="observacoes" rows={3} defaultValue={sessao?.observacoes ?? ""} />
      </div>
    </>
  );
}

function BotaoExcluir({ id, aoExcluir }: { id: string; aoExcluir: () => void }) {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string>();
  return (
    <div className="mt-4 text-sm">
      <button
        type="button"
        disabled={pendente}
        className="text-cinza underline hover:text-vermelho"
        onClick={() => {
          if (!window.confirm("Excluir esta sessão?")) return;
          iniciar(async () => {
            const r = await excluirSessao(id);
            if (r?.erro) setErro(r.erro);
            else aoExcluir();
          });
        }}
      >
        {pendente ? "Excluindo…" : "Excluir sessão"}
      </button>
      {erro && <p className="mt-1 text-vermelho">{erro}</p>}
    </div>
  );
}
