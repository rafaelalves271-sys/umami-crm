"use client";

import Link from "next/link";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { ETAPAS, formatarData, formatarMoeda, ORIGENS, TIPOS_ATIVIDADE } from "@/lib/rotulos";
import type { Atividade, EtapaFunil, Lead } from "@/lib/tipos";
import { Campo, FormAcao, Selecao } from "@/components/FormAcao";
import { atualizarLead, excluirLead, moverLead, registrarAtividade } from "../actions";
import { criarProposta } from "../propostas-actions";
import { BRIEFINGS, type Briefing } from "@/lib/briefings";
import { RespostasBriefing } from "@/components/Briefing";
import { BotaoCopiar } from "@/components/BotaoCopiar";

type Pessoa = { id: string; nome: string };

/** Cards movidos vão para o fim da coluna. */
const novaPosicao = () => Date.now() / 1000;

export function Quadro({
  leads,
  atividades,
  equipe,
  abrirLead,
  briefings,
  linkBriefing,
}: {
  leads: Lead[];
  atividades: Atividade[];
  equipe: Pessoa[];
  abrirLead: string | null;
  briefings: Briefing[];
  linkBriefing: string;
}) {
  const [otimistas, aplicar] = useOptimistic(leads, (atual, mov: { id: string; etapa: EtapaFunil; posicao: number }) =>
    atual.map((l) => (l.id === mov.id ? { ...l, etapa: mov.etapa, posicao: mov.posicao } : l)),
  );
  const [, iniciar] = useTransition();
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [sobre, setSobre] = useState<EtapaFunil | null>(null);
  const [aberto, setAberto] = useState<string | null>(abrirLead);
  const [erro, setErro] = useState<string | null>(null);
  const nomes = Object.fromEntries(equipe.map((e) => [e.id, e.nome]));

  function soltar(etapa: EtapaFunil) {
    const id = arrastando;
    setArrastando(null);
    setSobre(null);
    if (!id) return;
    const lead = otimistas.find((l) => l.id === id);
    if (!lead || lead.etapa === etapa) return;
    let motivo: string | undefined;
    if (etapa === "perdido") {
      motivo = window.prompt(`Por que ${lead.restaurante} foi perdido?`)?.trim();
      if (!motivo) return;
    }
    const posicao = novaPosicao();
    setErro(null);
    iniciar(async () => {
      aplicar({ id, etapa, posicao });
      const r = await moverLead(id, etapa, posicao, motivo);
      if (r?.erro) setErro(r.erro);
    });
  }

  const leadAberto = otimistas.find((l) => l.id === aberto) ?? null;

  return (
    <>
      {erro && <p className="mb-3 rounded-xl bg-vermelho/10 px-3 py-2 text-sm text-vermelho">{erro}</p>}
      <div className="flex gap-3 overflow-x-auto pb-4">
        {ETAPAS.map((etapa) => {
          const cards = otimistas.filter((l) => l.etapa === etapa.id).sort((a, b) => a.posicao - b.posicao);
          const total = cards.reduce((s, l) => s + (l.valor_estimado ?? 0), 0);
          return (
            <section
              key={etapa.id}
              onDragOver={(e) => {
                e.preventDefault();
                setSobre(etapa.id);
              }}
              onDragLeave={() => setSobre((s) => (s === etapa.id ? null : s))}
              onDrop={() => soltar(etapa.id)}
              className={`flex w-64 shrink-0 flex-col rounded-2xl border p-2 transition-colors ${
                sobre === etapa.id ? "border-vermelho bg-vermelho/5" : "border-linha bg-marfim-escuro/50"
              }`}
            >
              <header className="mb-2 px-2 pt-1">
                <div className="flex items-center justify-between">
                  <h2 className={`text-sm font-extrabold ${etapa.id === "fechado" ? "text-verde" : etapa.id === "perdido" ? "text-cinza" : ""}`}>{etapa.nome}</h2>
                  <span className="text-xs font-bold text-cinza">{cards.length}</span>
                </div>
                {total > 0 && <p className="text-xs text-cinza">{formatarMoeda(total)}/mês</p>}
              </header>
              <div className="flex min-h-24 flex-col gap-2">
                {cards.map((l) => (
                  <article
                    key={l.id}
                    draggable
                    onDragStart={() => setArrastando(l.id)}
                    onDragEnd={() => setArrastando(null)}
                    onClick={() => setAberto(l.id)}
                    className={`cursor-grab rounded-xl border border-linha bg-white p-3 text-sm shadow-xs hover:border-preto/40 ${arrastando === l.id ? "opacity-40" : ""}`}
                  >
                    <p className="font-extrabold">{l.restaurante}</p>
                    {l.valor_estimado != null && <p className="text-cinza">{formatarMoeda(l.valor_estimado)}/mês</p>}
                    <div className="mt-2 flex flex-wrap gap-1">
                      <span className="selo bg-marfim">{ORIGENS[l.origem]}</span>
                      {l.avulso && <span className="selo bg-marfim">Avulso</span>}
                      {briefings.some((b) => b.lead_id === l.id) && <span className="selo bg-verde/20">Briefing</span>}
                      {l.responsavel_id && nomes[l.responsavel_id] && <span className="selo bg-marfim">{nomes[l.responsavel_id].split(" ")[0]}</span>}
                    </div>
                    {l.proximo_passo && etapa.id !== "fechado" && etapa.id !== "perdido" && (
                      <p className="mt-2 text-xs text-cinza">→ {l.proximo_passo}</p>
                    )}
                    {etapa.id === "perdido" && l.motivo_perda && <p className="mt-2 text-xs text-cinza">Motivo: {l.motivo_perda}</p>}
                    {etapa.id === "fechado" && l.cliente_id && (
                      <Link onClick={(e) => e.stopPropagation()} href={`/clientes/${l.cliente_id}`} className="mt-2 block text-xs font-bold text-verde underline">
                        Abrir ficha do cliente
                      </Link>
                    )}
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      {leadAberto && (
        <PainelLead
          key={leadAberto.id}
          lead={leadAberto}
          atividades={atividades.filter((a) => a.lead_id === leadAberto.id)}
          briefings={briefings.filter((b) => b.lead_id === leadAberto.id)}
          linkBriefing={`${linkBriefing}?lead=${leadAberto.id}`}
          equipe={equipe}
          nomes={nomes}
          fechar={() => setAberto(null)}
        />
      )}
    </>
  );
}

function PainelLead({
  lead,
  atividades,
  equipe,
  nomes,
  fechar,
  briefings,
  linkBriefing,
}: {
  lead: Lead;
  briefings: Briefing[];
  linkBriefing: string;
  atividades: Atividade[];
  equipe: Pessoa[];
  nomes: Record<string, string>;
  fechar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [, iniciar] = useTransition();
  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog ref={ref} onClose={fechar} className="m-auto w-full max-w-2xl rounded-2xl border border-linha bg-marfim p-0 backdrop:bg-preto/40">
      <div className="flex items-center justify-between border-b border-linha px-5 py-3">
        <h2 className="font-extrabold">{lead.restaurante}</h2>
        <button type="button" onClick={() => ref.current?.close()} className="text-2xl leading-none text-cinza" aria-label="Fechar">×</button>
      </div>
      <div className="grid max-h-[80vh] gap-6 overflow-y-auto p-5 md:grid-cols-2">
        <FormAcao acao={atualizarLead} limparAoSalvar={false}>
          <input type="hidden" name="id" value={lead.id} />
          <Campo nome="restaurante" rotulo="Restaurante" padrao={lead.restaurante} obrigatorio />
          <Campo nome="contato_nome" rotulo="Contato" padrao={lead.contato_nome} />
          <div className="grid grid-cols-2 gap-3">
            <Campo nome="whatsapp" rotulo="WhatsApp" padrao={lead.whatsapp} />
            <Campo nome="cidade" rotulo="Cidade" padrao={lead.cidade} />
          </div>
          <Campo nome="email" rotulo="E-mail" tipo="email" padrao={lead.email} />
          <div className="grid grid-cols-2 gap-3">
            <Campo nome="valor_estimado" rotulo="Valor/mês (R$)" padrao={lead.valor_estimado} />
            <Selecao nome="origem" rotulo="Origem" opcoes={ORIGENS} padrao={lead.origem} />
          </div>
          <Selecao nome="responsavel_id" rotulo="Responsável" opcoes={equipe} padrao={lead.responsavel_id} vazio="Ninguém" />
          <Campo nome="proximo_passo" rotulo="Próximo passo" padrao={lead.proximo_passo} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="avulso" defaultChecked={lead.avulso} /> Sessão avulsa</label>
          {lead.consentimento_marketing && (
            <div className="rounded-xl bg-white p-3 text-sm">
              <p>Aceitou receber novidades{lead.consentimento_marketing_em ? ` em ${new Date(lead.consentimento_marketing_em).toLocaleDateString("pt-BR")}` : ""}.</p>
              <label className="mt-1 flex items-center gap-2"><input type="checkbox" name="revogar_marketing" /> Parar de enviar novidades (o contato pediu)</label>
            </div>
          )}
        </FormAcao>

        <div className="space-y-4">
          <div>
            <label className="rotulo" htmlFor="mover">Etapa</label>
            <select
              id="mover"
              className="campo"
              defaultValue={lead.etapa}
              onChange={(e) => {
                const etapa = e.target.value as EtapaFunil;
                let motivo: string | undefined;
                if (etapa === "perdido") {
                  motivo = window.prompt(`Por que ${lead.restaurante} foi perdido?`)?.trim();
                  if (!motivo) {
                    e.target.value = lead.etapa;
                    return;
                  }
                }
                iniciar(async () => {
                  await moverLead(lead.id, etapa, novaPosicao(), motivo);
                });
              }}
            >
              {ETAPAS.map((et) => (
                <option key={et.id} value={et.id}>{et.nome}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primario" onClick={() => iniciar(async () => { await criarProposta(lead.id); })}>Criar proposta</button>
            <Link className="btn-secundario" href={`/propostas?lead=${lead.id}`}>Propostas deste lead</Link>
          </div>
          <div className="cartao space-y-2 p-4">
            <h3 className="text-sm font-extrabold">Briefing de foto e vídeo</h3>
            {briefings.length === 0 ? (
              <p className="text-sm text-cinza">Ainda não recebido. Envie este link para o cliente preencher (as respostas caem aqui):</p>
            ) : (
              briefings.map((b) => (
                <details key={b.id} className="rounded-xl border border-linha bg-white p-3">
                  <summary className="cursor-pointer text-sm font-bold">Recebido em {formatarData(b.created_at, true)}</summary>
                  <div className="mt-3"><RespostasBriefing def={BRIEFINGS[b.tipo]} respostas={b.respostas} /></div>
                </details>
              ))
            )}
            <BotaoCopiar texto={linkBriefing} rotulo="Copiar link do briefing deste lead" />
          </div>
          <div className="cartao p-4">
            <h3 className="mb-2 text-sm font-extrabold">Registrar contato ou agendar follow-up</h3>
            <FormAcao acao={registrarAtividade} botao="Registrar">
              <input type="hidden" name="lead_id" value={lead.id} />
              <Selecao nome="tipo" rotulo="Tipo" opcoes={TIPOS_ATIVIDADE} padrao="ligacao" />
              <Campo nome="descricao" rotulo="O que aconteceu ou o que fazer" obrigatorio />
              <Campo nome="data_prevista" rotulo="Agendar para (opcional)" tipo="datetime-local" />
              <Selecao nome="responsavel_id" rotulo="Responsável" opcoes={equipe} padrao={lead.responsavel_id} />
            </FormAcao>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-extrabold">Histórico</h3>
            {atividades.length === 0 ? (
              <p className="text-sm text-cinza">Nenhuma atividade ainda.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {atividades.map((a) => (
                  <li key={a.id} className="border-l-2 border-linha pl-3">
                    <p className="font-bold">{TIPOS_ATIVIDADE[a.tipo]}{a.data_prevista && !a.concluida_em ? ` agendado para ${formatarData(a.data_prevista, true)}` : ""}</p>
                    <p>{a.descricao}</p>
                    <p className="text-xs text-cinza">{formatarData(a.created_at, true)}{a.autor_id && nomes[a.autor_id] ? ` · ${nomes[a.autor_id]}` : ""}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            className="text-sm text-vermelho underline"
            onClick={() => {
              if (window.confirm(`Excluir o lead ${lead.restaurante}? Isso não pode ser desfeito.`)) {
                iniciar(async () => {
                  await excluirLead(lead.id);
                  ref.current?.close();
                });
              }
            }}
          >
            Excluir lead
          </button>
        </div>
      </div>
    </dialog>
  );
}
