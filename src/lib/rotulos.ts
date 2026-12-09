import type { EtapaFunil, OrigemLead, StatusCliente, TipoAtividade, TipoRestaurante } from "./tipos";

export const ETAPAS: { id: EtapaFunil; nome: string }[] = [
  { id: "lead_novo", nome: "Lead novo" },
  { id: "primeiro_contato", nome: "Primeiro contato" },
  { id: "reuniao_marcada", nome: "Reunião marcada" },
  { id: "proposta_enviada", nome: "Proposta enviada" },
  { id: "negociacao", nome: "Negociação" },
  { id: "fechado", nome: "Fechado" },
  { id: "perdido", nome: "Perdido" },
];

export const NOME_ETAPA = Object.fromEntries(ETAPAS.map((e) => [e.id, e.nome])) as Record<EtapaFunil, string>;

export const ORIGENS: Record<OrigemLead, string> = {
  instagram: "Instagram",
  indicacao: "Indicação",
  prospeccao: "Prospecção",
  site: "Site",
  outro: "Outro",
};

export const TIPOS_RESTAURANTE: Record<TipoRestaurante, string> = {
  salao: "Salão",
  delivery: "Delivery",
  ambos: "Salão e delivery",
};

export const STATUS_CLIENTE: Record<StatusCliente, string> = {
  ativo: "Ativo",
  pausado: "Pausado",
  encerrado: "Encerrado",
};

export const TIPOS_ATIVIDADE: Record<TipoAtividade, string> = {
  nota: "Nota",
  ligacao: "Ligação",
  reuniao: "Reunião",
  whatsapp: "WhatsApp",
  email: "E-mail",
  followup: "Follow-up",
};

export const FUSO = "America/Sao_Paulo";

export function formatarMoeda(valor: number | null | undefined) {
  if (valor == null) return "—";
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function formatarData(iso: string | null | undefined, comHora = false) {
  if (!iso) return "—";
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return d.toLocaleString("pt-BR", {
    timeZone: FUSO,
    day: "2-digit",
    month: "short",
    ...(comHora ? { hour: "2-digit", minute: "2-digit" } : { year: "numeric" }),
  });
}

/** Converte "2026-12-09T14:30" digitado no fuso de São Paulo para ISO UTC. */
export function localParaIso(valor: string) {
  if (!valor) return null;
  return new Date(`${valor}:00-03:00`).toISOString();
}

/** Fim do dia de hoje em São Paulo, em ISO UTC. */
export function fimDeHojeIso() {
  const hoje = new Date().toLocaleDateString("en-CA", { timeZone: FUSO });
  return new Date(`${hoje}T23:59:59-03:00`).toISOString();
}

/** Agora deslocado em N dias, em ISO UTC (negativo = passado). */
export function diasAPartirDeAgoraIso(dias: number) {
  return new Date(Date.now() + dias * 864e5).toISOString();
}

export function hojePorExtenso() {
  return new Date().toLocaleDateString("pt-BR", { timeZone: FUSO, weekday: "long", day: "numeric", month: "long" });
}
