import type { EtapaFunil, EtapaProducao, StatusProposta, FormatoPost, OrigemLead, StatusCliente, StatusPost, StatusSolicitacao, TipoAtividade, TipoRestaurante } from "./tipos";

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
  encerrado: "Inativo",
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

/** Começo do dia de hoje em São Paulo, em ISO UTC. */
export function inicioDeHojeIso() {
  return new Date(`${hojeIsoData()}T00:00:00-03:00`).toISOString();
}

/** Agora deslocado em N dias, em ISO UTC (negativo = passado). */
export function diasAPartirDeAgoraIso(dias: number) {
  return new Date(Date.now() + dias * 864e5).toISOString();
}

export function hojePorExtenso() {
  return new Date().toLocaleDateString("pt-BR", { timeZone: FUSO, weekday: "long", day: "numeric", month: "long" });
}


export const FORMATOS: Record<FormatoPost, string> = {
  feed: "Feed",
  carrossel: "Carrossel",
  reels: "Reels",
  stories: "Stories",
  video: "Vídeo",
};

export const STATUS_POST: Record<StatusPost, { nome: string; classe: string }> = {
  em_producao: { nome: "Em produção", classe: "bg-marfim-escuro text-preto" },
  aguardando_aprovacao: { nome: "Aguardando aprovação", classe: "bg-vermelho text-marfim" },
  ajuste_solicitado: { nome: "Ajuste solicitado", classe: "bg-vermelho/15 text-vermelho" },
  aprovado: { nome: "Aprovado", classe: "bg-verde text-white" },
  publicado: { nome: "Publicado", classe: "bg-preto text-marfim" },
};

export const STATUS_SOLICITACAO: Record<StatusSolicitacao, string> = {
  aberta: "Aberta",
  em_andamento: "Em andamento",
  aguardando_cliente: "Aguardando cliente",
  concluida: "Concluída",
};

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** Mês no formato "2026-12". Inválido ou ausente = mês atual em São Paulo. */
export function lerMes(valor: unknown) {
  if (typeof valor === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(valor)) return valor;
  return new Date().toLocaleDateString("en-CA", { timeZone: FUSO }).slice(0, 7);
}

export function nomeMes(mes: string) {
  const [a, m] = mes.split("-").map(Number);
  return `${MESES[m - 1]} de ${a}`;
}

export function deslocarMes(mes: string, delta: number) {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

/** Primeiro e último dia do mês ("2026-12-01", "2026-12-31"). */
export function limitesMes(mes: string) {
  const [a, m] = mes.split("-").map(Number);
  const ultimo = new Date(Date.UTC(a, m, 0)).getUTCDate();
  return { inicio: `${mes}-01`, fim: `${mes}-${String(ultimo).padStart(2, "0")}` };
}

export const DIAS_SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

/** Dias do mês em semanas completas de domingo a sábado; null fora do mês. */
export function celulasDoMes(mes: string): (string | null)[] {
  const { inicio, fim } = limitesMes(mes);
  const primeiroDiaSemana = new Date(`${inicio}T12:00:00Z`).getUTCDay();
  const celulas: (string | null)[] = [
    ...Array.from({ length: primeiroDiaSemana }, () => null),
    ...Array.from({ length: Number(fim.slice(8)) }, (_, i) => `${mes}-${String(i + 1).padStart(2, "0")}`),
  ];
  while (celulas.length % 7) celulas.push(null);
  return celulas;
}

export function hojeIsoData() {
  return new Date().toLocaleDateString("en-CA", { timeZone: FUSO });
}

export function ehVideo(path: string) {
  return /\.(mp4|mov|webm|m4v)$/i.test(path);
}

export const ETAPAS_PRODUCAO: Record<EtapaProducao, string> = {
  roteiro: "Roteiro",
  captacao: "Captação",
  edicao: "Edição",
  design: "Design",
  legenda: "Legenda",
  publicacao: "Publicação",
};

export const STATUS_PROPOSTA: Record<StatusProposta, { nome: string; classe: string }> = {
  rascunho: { nome: "Rascunho", classe: "bg-marfim-escuro text-preto" },
  enviada: { nome: "Enviada", classe: "bg-preto text-marfim" },
  visualizada: { nome: "Visualizada", classe: "bg-vermelho/15 text-vermelho" },
  aceita: { nome: "Aceita", classe: "bg-verde text-white" },
  recusada: { nome: "Recusada", classe: "bg-preto/10 text-cinza" },
};

/** Totais da proposta: mensal e avulso separados, com o desconto em % aplicado a cada um. */
export function totaisProposta(itens: { valor: number; quantidade: number; recorrencia: "mensal" | "avulso" }[], descontoPercentual: number) {
  const soma = (r: "mensal" | "avulso") => itens.filter((i) => i.recorrencia === r).reduce((s, i) => s + Number(i.valor) * i.quantidade, 0);
  const fator = 1 - Number(descontoPercentual || 0) / 100;
  const mensal = soma("mensal");
  const avulso = soma("avulso");
  return { mensal, avulso, mensalFinal: mensal * fator, avulsoFinal: avulso * fator };
}

/** Texto inicial das condições de cada proposta nova. Edite na proposta antes de enviar. */
export const CONDICOES_PADRAO = `Valores válidos até a data de validade desta proposta.`;


export const FORMAS_PAGAMENTO: Record<string, string> = {
  pix: "Pix",
  cartao_credito: "Cartão de crédito",
  cartao_debito: "Cartão de débito",
  boleto: "Boleto",
  transferencia: "Transferência",
  dinheiro: "Dinheiro",
  debito_automatico: "Débito automático",
};

export type EscopoFinanceiro = "empresa" | "pessoal";
export const lerEscopo = (v: unknown): EscopoFinanceiro => (v === "pessoal" ? "pessoal" : "empresa");

/** Criadas automaticamente na primeira vez que o administrador abre a aba Pessoal. */
export const CATEGORIAS_PESSOAIS_PADRAO = [
  "Moradia (aluguel, condomínio, IPTU)",
  "Contas da casa (luz, água, gás, internet)",
  "Mercado",
  "Restaurantes e delivery",
  "Transporte e carro",
  "Saúde e plano de saúde",
  "Educação e cursos",
  "Lazer e viagens",
  "Roupas e cuidados pessoais",
  "Assinaturas e streaming",
  "Cartão de crédito e empréstimos",
  "Impostos (IR, IPVA)",
  "Investimentos e reserva",
  "Outros",
];
