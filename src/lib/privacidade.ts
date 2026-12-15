/**
 * Dados da Umami usados na Política de Privacidade e nos avisos da LGPD.
 * Atualize aqui se algum dado da empresa mudar.
 */
export const CONTROLADOR = {
  nomeFantasia: "Umami Estúdio Criativo",
  razaoSocial: "João Rafael Alves de Assis",
  cnpj: "46.950.633/0001-61",
  endereco: "Rua Maria Evangelista Santos, nº 5, Água Branca, Jequié (BA)",
  // Canal do titular e do encarregado (DPO). Pode ser um e-mail só para isso, ex.: privacidade@umamiestudiocriativo.com.br
  emailPrivacidade: "umamiestudiocriativo@gmail.com",
  // Nome de quem responde pelos pedidos de privacidade (ou "Canal de privacidade da Umami", se for agente de pequeno porte sem encarregado nomeado)
  encarregado: "João Rafael",
  whatsapp: "(73) 98875-8886",
};

/** Data da versão da Política. Mude quando alterar o texto; ela é gravada junto com o aceite do aviso. */
export const VERSAO_POLITICA = "2026-12-14";

/** Quantos dias o link público de entrega e de relatório fica válido. */
export const DIAS_LINK_PUBLICO = 90;

/** Depois de quantos dias do fim da validade a proposta deixa de abrir pelo link. */
export const DIAS_PROPOSTA_APOS_VALIDADE = 60;

/** Prazos de guarda (iguais aos da função aplicar_retencao no banco). Aparecem na Política. */
export const PRAZOS = {
  clienteInativoAnos: 5,
  leadParadoAnos: 2,
  pagamentoAnos: 6,
  auditoriaAnos: 2,
  ipBriefingDias: 7,
};

export function linkExpirado(expiraEm: string | null | undefined) {
  return !!expiraEm && new Date(expiraEm).getTime() < Date.now();
}

/** A proposta para de abrir pelo link DIAS_PROPOSTA_APOS_VALIDADE dias depois da validade. */
export function propostaExpirada(validade: string) {
  const limite = new Date(`${validade}T23:59:59-03:00`).getTime() + DIAS_PROPOSTA_APOS_VALIDADE * 86400000;
  return Number.isFinite(limite) && limite < Date.now();
}

/** Dias corridos desde uma data (para o prazo de resposta de pedidos de titulares). */
export function diasDesde(iso: string) {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}
