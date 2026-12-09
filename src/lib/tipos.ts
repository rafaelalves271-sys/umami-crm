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

export type Contrato = {
  id: string;
  cliente_id: string;
  pacote: string;
  valor_mensal: number;
  inicio: string;
  renovacao: string | null;
  ativo: boolean;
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
