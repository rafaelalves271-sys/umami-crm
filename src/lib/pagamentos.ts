import "server-only";
import { createAdminClient } from "./supabase/server";
import { enviarEmail, modeloEmail } from "./email";
import { formatarData, formatarMoeda, hojeIsoData, limitesMes, nomeMes } from "./rotulos";

type Admin = ReturnType<typeof createAdminClient>;

/** E-mails que recebem a cobrança: contatos do cliente com e-mail + logins do cliente na área do cliente. */
export async function emailsDoCliente(clienteId: string, admin: Admin = createAdminClient()) {
  const [{ data: contatos }, { data: logins }] = await Promise.all([
    admin.from("contatos").select("email").eq("cliente_id", clienteId),
    admin.from("profiles").select("email").eq("cliente_id", clienteId).eq("perfil", "cliente"),
  ]);
  const todos = [...(contatos ?? []), ...(logins ?? [])]
    .map((c) => String(c.email ?? "").trim().toLowerCase())
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
  return [...new Set(todos)];
}

/**
 * Envia o lembrete de um pagamento ao cliente e marca o envio.
 * Usa a chave de serviço: chame só depois de conferir que é o administrador (ou o agendador).
 */
export async function enviarLembretePagamento(id: string, admin: Admin = createAdminClient()): Promise<{ ok?: string; erro?: string }> {
  const { data: p } = await admin
    .from("pagamentos_clientes")
    .select("id, cliente_id, descricao, valor, vencimento, pago_em, cliente:clientes(nome)")
    .eq("id", id)
    .single();
  if (!p) return { erro: "Pagamento não encontrado." };
  if (p.pago_em) return { erro: "Este pagamento já está marcado como pago." };
  if (!p.cliente_id) return { erro: "O cliente deste pagamento foi excluído." };
  if (!process.env.RESEND_API_KEY) return { erro: "O envio de e-mails não está configurado (RESEND_API_KEY)." };

  const para = await emailsDoCliente(p.cliente_id, admin);
  const nomeCliente = (p.cliente as unknown as { nome: string } | null)?.nome ?? "";
  if (para.length === 0) return { erro: `${nomeCliente || "O cliente"} não tem e-mail cadastrado. Adicione um contato com e-mail na ficha do cliente.` };

  const hoje = hojeIsoData();
  const quando = p.vencimento === hoje ? "vence hoje" : p.vencimento < hoje ? `venceu em ${formatarData(p.vencimento)}` : `vence em ${formatarData(p.vencimento)}`;
  const texto =
    `Olá${nomeCliente ? `, ${nomeCliente}` : ""}! Passando para lembrar que o pagamento "${p.descricao}", ` +
    `no valor de ${formatarMoeda(Number(p.valor))}, ${quando}.\n\n` +
    (process.env.EMAIL_COBRANCA_INSTRUCOES ? `${process.env.EMAIL_COBRANCA_INSTRUCOES}\n\n` : "") +
    `Se você já fez o pagamento, pode desconsiderar este e-mail. Qualquer dúvida, é só responder ou falar com a gente.\n\nObrigado!\nUmami Estúdio Criativo`;

  const enviado = await enviarEmail({
    para,
    assunto: `Lembrete de pagamento: ${p.descricao} (${formatarMoeda(Number(p.valor))})`,
    html: modeloEmail("Lembrete de pagamento", texto),
  });
  if (!enviado) return { erro: "Não foi possível enviar o e-mail agora. Tente de novo em alguns minutos." };
  await admin.from("pagamentos_clientes").update({ lembrete_enviado_em: new Date().toISOString() }).eq("id", id);
  return { ok: `Lembrete enviado para ${para.join(", ")}.` };
}

/** Cria as mensalidades do mês a partir dos contratos ativos (sem duplicar). Devolve quantas criou. */
export async function gerarMensalidades(mes: string, admin: Admin = createAdminClient()) {
  const { inicio, fim } = limitesMes(mes);
  const ultimoDia = Number(fim.slice(8));
  const [{ data: contratos }, { data: existentes }] = await Promise.all([
    admin.from("contratos").select("id, cliente_id, pacote, valor_mensal, inicio, renovacao, dia_vencimento, cliente:clientes(status)").eq("ativo", true).eq("tipo", "mensal").lte("inicio", fim),
    admin.from("pagamentos_clientes").select("contrato_id").not("contrato_id", "is", null).gte("vencimento", inicio).lte("vencimento", fim),
  ]);
  const jaTem = new Set((existentes ?? []).map((e) => e.contrato_id));
  const novos = (contratos ?? [])
    .filter((c) => !jaTem.has(c.id) && Number(c.valor_mensal) > 0)
    .filter((c) => (c.cliente as unknown as { status: string } | null)?.status !== "encerrado")
    .map((c) => ({
      cliente_id: c.cliente_id,
      contrato_id: c.id,
      tipo: "mensalidade",
      descricao: `Mensalidade ${nomeMes(mes).replace(" de ", "/")} · ${c.pacote}`,
      valor: Number(c.valor_mensal),
      vencimento: `${mes}-${String(Math.min(Number(c.dia_vencimento ?? 10), ultimoDia)).padStart(2, "0")}`,
    }));
  let criadas = 0;
  for (const n of novos) {
    const { error } = await admin.from("pagamentos_clientes").insert(n);
    if (!error) criadas++;
    else if (error.code !== "23505") console.error("Erro ao gerar mensalidade:", error.message);
  }
  return criadas;
}
