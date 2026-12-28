export type Perfil = "admin" | "equipe" | "cliente";
export type TipoRestaurante = "salao" | "delivery" | "ambos";
export type StatusCliente = "ativo" | "pausado" | "encerrado";
export type EtapaFunil =
  | "lead_novo"
  | "primeiro_contato"
  | "reuniao_marcada"
  | "proposta_enviada"
  | "negociacao"
  | "fechado"
  | "perdido";
export type OrigemLead = "instagram" | "indicacao" | "prospeccao" | "site" | "outro";
export type TipoAtividade = "nota" | "ligacao" | "reuniao" | "whatsapp" | "email" | "followup";

export type Usuario = {
  id: string;
  nome: string;
  email: string;
  perfil: Perfil;
  cliente_id: string | null;
};

export type Cliente = {
  id: string;
  nome: string;
  tipo: TipoRestaurante;
  cidade: string | null;
  instagram: string | null;
  ifood: string | null;
  site: string | null;
  status: StatusCliente;
  responsavel_id: string | null;
  observacoes: string | null;
  avulso: boolean;
  encerrado_em?: string | null;
  anonimizado_em?: string | null;
  created_at: string;
};

export type Contato = {
  id: string;
  cliente_id: string;
  nome: string;
  cargo: string | null;
  whatsapp: string | null;
  email: string | null;
};

export type TipoContrato = "mensal" | "avulso";

export type Contrato = {
  id: string;
  cliente_id: string;
  pacote: string;
  /** mensal: valor por mês. avulso: valor único (fica em valor_mensal). */
  tipo: TipoContrato;
  valor_mensal: number;
  inicio: string;
  renovacao: string | null;
  ativo: boolean;
  dia_vencimento: number;
};

export type Lead = {
  id: string;
  restaurante: string;
  contato_nome: string | null;
  whatsapp: string | null;
  email: string | null;
  cidade: string | null;
  etapa: EtapaFunil;
  valor_estimado: number | null;
  origem: OrigemLead;
  proximo_passo: string | null;
  motivo_perda: string | null;
  responsavel_id: string | null;
  cliente_id: string | null;
  avulso: boolean;
  consentimento_marketing?: boolean;
  consentimento_marketing_em?: string | null;
  aviso_privacidade_em?: string | null;
  posicao: number;
  created_at: string;
  updated_at: string;
};

export type Atividade = {
  id: string;
  lead_id: string | null;
  cliente_id: string | null;
  tipo: TipoAtividade;
  descricao: string;
  data_prevista: string | null;
  concluida_em: string | null;
  responsavel_id: string | null;
  autor_id: string | null;
  created_at: string;
};

export type FormatoPost = "feed" | "reels" | "stories" | "video" | "carrossel";
export type StatusPost = "em_producao" | "aguardando_aprovacao" | "ajuste_solicitado" | "aprovado" | "publicado";
export type DecisaoArte = "pendente" | "aprovada" | "ajuste";
export type StatusSolicitacao = "aberta" | "em_andamento" | "aguardando_cliente" | "concluida";

export type Post = {
  id: string;
  cliente_id: string;
  data_publicacao: string;
  formato: FormatoPost;
  titulo: string;
  legenda: string | null;
  status: StatusPost;
  prazo_aprovacao: string | null;
  created_at: string;
};

export type VersaoArte = {
  id: string;
  post_id: string;
  numero: number;
  arquivo_path: string;
  decisao: DecisaoArte;
  comentario_cliente: string | null;
  decidido_por: string | null;
  decidido_em: string | null;
  created_at: string;
};

export type Relatorio = {
  id: string;
  cliente_id: string;
  mes: string;
  arquivo_path: string;
  resumo: string | null;
  token: string;
  link_expira_em?: string | null;
  avisado_em: string | null;
  created_at: string;
};

export type Solicitacao = {
  id: string;
  cliente_id: string;
  titulo: string;
  descricao: string | null;
  status: StatusSolicitacao;
  responsavel_id: string | null;
  aberta_por: string | null;
  created_at: string;
  updated_at: string;
};

export type ArquivoEntrega = {
  id: string;
  entrega_id: string;
  arquivo_path: string;
  nome: string;
  tamanho: number | null;
  tipo: string | null;
  created_at: string;
};

export type Entrega = {
  id: string;
  cliente_id: string;
  titulo: string;
  descricao: string | null;
  link_externo: string | null;
  token: string;
  link_expira_em?: string | null;
  created_at: string;
  arquivos: ArquivoEntrega[];
};

export type EtapaProducao = "roteiro" | "captacao" | "edicao" | "design" | "legenda" | "publicacao";

export type Tarefa = {
  id: string;
  post_id: string;
  etapa: EtapaProducao;
  responsavel_id: string | null;
  prazo: string | null;
  concluida_em: string | null;
};

/** Item da lista livre de tarefas do dia (tela Tarefas). Não confundir com Tarefa, a etapa de produção de um post. */
export type TarefaDia = {
  id: string;
  descricao: string;
  data: string;
  responsavel_id: string | null;
  concluida_em: string | null;
  cliente: { id: string; nome: string; avulso: boolean } | null;
};

/** Sessão de captação (tela Agenda). Horários no formato "HH:MM:SS", no fuso de São Paulo. */
export type Sessao = {
  id: string;
  titulo: string | null;
  data: string;
  inicio: string | null;
  fim: string | null;
  local: string | null;
  observacoes: string | null;
  responsavel_id: string | null;
  cliente: { id: string; nome: string; avulso: boolean } | null;
};

export type Recorrencia = "mensal" | "avulso";
export type StatusProposta = "rascunho" | "enviada" | "visualizada" | "aceita" | "recusada";

export type Pacote = {
  id: string;
  nome: string;
  descricao: string | null;
  itens: string[];
  valor: number;
  recorrencia: Recorrencia;
  ativo: boolean;
  ordem: number;
};

export type ItemProposta = {
  id: string;
  proposta_id: string;
  pacote_id: string | null;
  nome: string;
  descricao: string | null;
  itens: string[];
  valor: number;
  recorrencia: Recorrencia;
  quantidade: number;
  ordem: number;
};

export type Proposta = {
  id: string;
  lead_id: string | null;
  cliente_id: string | null;
  token: string;
  restaurante: string;
  contato_nome: string | null;
  validade: string;
  desconto_percentual: number;
  observacoes: string | null;
  condicoes: string | null;
  status: StatusProposta;
  visualizada_em: string | null;
  respondida_em: string | null;
  created_at: string;
  updated_at: string;
};

export type CategoriaGasto = {
  id: string;
  nome: string;
  ordem: number;
  ativo: boolean;
};

export type Gasto = {
  id: string;
  data: string;
  descricao: string;
  categoria_id: string | null;
  valor: number;
  forma_pagamento: string | null;
  fixo: boolean;
  pago: boolean;
  observacoes: string | null;
  created_at: string;
};

export type PagamentoCliente = {
  id: string;
  /** null quando o cliente foi excluído (o pagamento recebido fica no histórico) */
  cliente_id: string | null;
  /** nome guardado do cliente, preenchido quando o cliente é excluído */
  cliente_nome: string | null;
  contrato_id: string | null;
  tipo: "mensalidade" | "avulso";
  descricao: string;
  valor: number;
  vencimento: string;
  pago_em: string | null;
  forma_pagamento: string | null;
  observacoes: string | null;
  enviar_lembrete: boolean;
  lembrete_enviado_em: string | null;
  created_at: string;
};
