"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirAdmin, exigirEquipe } from "@/lib/auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { localParaIso } from "@/lib/rotulos";
import type { EtapaFunil } from "@/lib/tipos";
import { anonimizarCliente as anonimizar, apagarArquivosDoCliente } from "@/lib/privacidade-servidor";

export type Estado = { erro?: string; ok?: string } | undefined;

const txt = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};
const num = (f: FormData, k: string) => {
  const v = txt(f, k);
  if (v == null) return null;
  const n = Number(v.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

// ------------------------------------------------------------ Leads / funil
export async function criarLead(_: Estado, f: FormData): Promise<Estado> {
  const usuario = await exigirEquipe();
  const restaurante = txt(f, "restaurante");
  if (!restaurante) return { erro: "Informe o nome do restaurante." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("leads")
    .insert({
      restaurante,
      contato_nome: txt(f, "contato_nome"),
      whatsapp: txt(f, "whatsapp"),
      email: txt(f, "email"),
      cidade: txt(f, "cidade"),
      valor_estimado: num(f, "valor_estimado"),
      origem: txt(f, "origem") ?? "outro",
      proximo_passo: txt(f, "proximo_passo"),
      responsavel_id: txt(f, "responsavel_id") ?? usuario.id,
    })
    .select("id")
    .single();
  if (error) return { erro: "Não foi possível salvar o lead." };

  const followup = localParaIso(String(f.get("data_followup") ?? ""));
  if (followup) {
    await supabase.from("atividades").insert({
      lead_id: data.id,
      tipo: "followup",
      descricao: txt(f, "proximo_passo") ?? "Fazer contato",
      data_prevista: followup,
      responsavel_id: txt(f, "responsavel_id") ?? usuario.id,
    });
  }
  revalidatePath("/funil");
  revalidatePath("/hoje");
  return { ok: "Lead criado." };
}

export async function moverLead(leadId: string, etapa: EtapaFunil, posicao: number, motivoPerda?: string) {
  await exigirEquipe();
  const supabase = await createClient();
  if (etapa === "fechado") {
    const { error } = await supabase.rpc("converter_lead", { p_lead_id: leadId });
    if (error) return { erro: "Não foi possível fechar o lead." };
    await supabase.from("leads").update({ posicao }).eq("id", leadId);
  } else {
    const update: Record<string, unknown> = { etapa, posicao };
    if (etapa === "perdido") update.motivo_perda = motivoPerda;
    const { error } = await supabase.from("leads").update(update).eq("id", leadId);
    if (error) return { erro: etapa === "perdido" ? "Informe o motivo da perda." : "Não foi possível mover o lead." };
  }
  revalidatePath("/funil");
  revalidatePath("/clientes");
  return { ok: "ok" };
}

export async function atualizarLead(_: Estado, f: FormData): Promise<Estado> {
  await exigirEquipe();
  const id = txt(f, "id");
  if (!id) return { erro: "Lead inválido." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("leads")
    .update({
      restaurante: txt(f, "restaurante") ?? undefined,
      contato_nome: txt(f, "contato_nome"),
      whatsapp: txt(f, "whatsapp"),
      email: txt(f, "email"),
      cidade: txt(f, "cidade"),
      valor_estimado: num(f, "valor_estimado"),
      origem: txt(f, "origem") ?? "outro",
      proximo_passo: txt(f, "proximo_passo"),
      responsavel_id: txt(f, "responsavel_id"),
      avulso: f.get("avulso") === "on",
      // Revogação do consentimento de marketing (LGPD, art. 8º, § 5º)
      ...(f.get("revogar_marketing") === "on" ? { consentimento_marketing: false, consentimento_marketing_em: null } : {}),
    })
    .eq("id", id);
  if (error) return { erro: "Não foi possível salvar." };
  revalidatePath("/funil");
  return { ok: "Lead atualizado." };
}

export async function excluirLead(id: string) {
  await exigirEquipe();
  const supabase = await createClient();
  await supabase.from("leads").delete().eq("id", id);
  revalidatePath("/funil");
}

// ------------------------------------------------------------ Atividades / follow-ups
export async function registrarAtividade(_: Estado, f: FormData): Promise<Estado> {
  const usuario = await exigirEquipe();
  const descricao = txt(f, "descricao");
  if (!descricao) return { erro: "Descreva a atividade." };
  const dataPrevista = localParaIso(String(f.get("data_prevista") ?? ""));
  const tipo = txt(f, "tipo") ?? "nota";
  if (tipo === "followup" && !dataPrevista) return { erro: "Informe a data do follow-up." };

  const supabase = await createClient();
  const { error } = await supabase.from("atividades").insert({
    lead_id: txt(f, "lead_id"),
    cliente_id: txt(f, "cliente_id"),
    tipo,
    descricao,
    data_prevista: dataPrevista,
    concluida_em: dataPrevista ? null : new Date().toISOString(),
    responsavel_id: txt(f, "responsavel_id") ?? usuario.id,
  });
  if (error) return { erro: "Não foi possível registrar." };
  revalidatePath("/hoje");
  revalidatePath("/funil");
  const cliente = txt(f, "cliente_id");
  if (cliente) revalidatePath(`/clientes/${cliente}`);
  return { ok: dataPrevista ? "Follow-up agendado." : "Atividade registrada." };
}

export async function concluirFollowup(id: string) {
  await exigirEquipe();
  const supabase = await createClient();
  await supabase.from("atividades").update({ concluida_em: new Date().toISOString() }).eq("id", id);
  revalidatePath("/hoje");
  revalidatePath("/clientes", "layout");
  revalidatePath("/funil");
}

// ------------------------------------------------------------ Clientes
export async function criarCliente(_: Estado, f: FormData): Promise<Estado> {
  const usuario = await exigirEquipe();
  const nome = txt(f, "nome");
  if (!nome) return { erro: "Informe o nome do restaurante." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clientes")
    .insert({
      nome,
      tipo: txt(f, "tipo") ?? "ambos",
      cidade: txt(f, "cidade"),
      instagram: txt(f, "instagram"),
      responsavel_id: txt(f, "responsavel_id") ?? usuario.id,
      avulso: txt(f, "plano") === "avulso",
    })
    .select("id")
    .single();
  if (error) return { erro: "Não foi possível criar o cliente." };
  redirect(`/clientes/${data.id}`);
}

export async function atualizarCliente(_: Estado, f: FormData): Promise<Estado> {
  await exigirEquipe();
  const id = txt(f, "id");
  if (!id) return { erro: "Cliente inválido." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("clientes")
    .update({
      nome: txt(f, "nome") ?? undefined,
      tipo: txt(f, "tipo") ?? "ambos",
      cidade: txt(f, "cidade"),
      instagram: txt(f, "instagram"),
      ifood: txt(f, "ifood"),
      site: txt(f, "site"),
      status: txt(f, "status") ?? "ativo",
      responsavel_id: txt(f, "responsavel_id"),
      observacoes: txt(f, "observacoes"),
      avulso: f.get("avulso") === "on",
    })
    .eq("id", id);
  if (error) return { erro: "Não foi possível salvar." };
  revalidatePath(`/clientes/${id}`);
  revalidatePath("/clientes");
  return { ok: "Dados salvos." };
}

export async function salvarContato(_: Estado, f: FormData): Promise<Estado> {
  await exigirEquipe();
  const cliente_id = txt(f, "cliente_id");
  const nome = txt(f, "nome");
  if (!cliente_id || !nome) return { erro: "Informe o nome do contato." };
  const supabase = await createClient();
  const { error } = await supabase.from("contatos").insert({
    cliente_id,
    nome,
    cargo: txt(f, "cargo"),
    whatsapp: txt(f, "whatsapp"),
    email: txt(f, "email"),
  });
  if (error) return { erro: "Não foi possível salvar o contato." };
  revalidatePath(`/clientes/${cliente_id}`);
  return { ok: "Contato adicionado." };
}

/** Correção de dados do contato (LGPD, art. 18, III). */
export async function editarContato(_: Estado, f: FormData): Promise<Estado> {
  await exigirEquipe();
  const id = txt(f, "id");
  const cliente_id = txt(f, "cliente_id");
  const nome = txt(f, "nome");
  if (!id || !cliente_id || !nome) return { erro: "Informe o nome do contato." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("contatos")
    .update({ nome, cargo: txt(f, "cargo"), whatsapp: txt(f, "whatsapp"), email: txt(f, "email") })
    .eq("id", id);
  if (error) return { erro: "Não foi possível salvar o contato." };
  revalidatePath(`/clientes/${cliente_id}`);
  return { ok: "Contato atualizado." };
}

export async function excluirContato(id: string, clienteId: string) {
  await exigirEquipe();
  const supabase = await createClient();
  await supabase.from("contatos").delete().eq("id", id);
  revalidatePath(`/clientes/${clienteId}`);
}

/**
 * Exclui um contrato. Mensalidades já pagas e as atrasadas (vencidas e não pagas) ficam no histórico,
 * só perdem o vínculo com o contrato. As mensalidades ainda não pagas que vencem de hoje em diante são apagadas.
 */
export async function excluirContrato(id: string, clienteId: string): Promise<Estado> {
  await exigirAdmin();
  const supabase = await createClient();
  const hoje = new Date().toISOString().slice(0, 10);
  const { error: erroPagamentos } = await supabase
    .from("pagamentos_clientes")
    .delete()
    .eq("contrato_id", id)
    .is("pago_em", null)
    .gte("vencimento", hoje);
  if (erroPagamentos) return { erro: "Não foi possível apagar as mensalidades futuras do contrato." };
  const { error } = await supabase.from("contratos").delete().eq("id", id);
  if (error) return { erro: "Não foi possível excluir o contrato." };
  revalidatePath(`/clientes/${clienteId}`);
  revalidatePath("/pagamentos");
  revalidatePath("/painel");
  return { ok: "Contrato excluído." };
}

/** Botão Ativo/Inativo da ficha. Inativo some da lista padrão e perde a área do cliente; nada é apagado. */
export async function alterarAtivoCliente(id: string, ativo: boolean): Promise<Estado> {
  await exigirEquipe();
  const supabase = await createClient();
  const { error } = await supabase.from("clientes").update({ status: ativo ? "ativo" : "encerrado" }).eq("id", id);
  if (error) return { erro: "Não foi possível mudar o status." };
  revalidatePath(`/clientes/${id}`);
  revalidatePath("/clientes");
  return { ok: ativo ? "Cliente ativado." : "Cliente desativado." };
}

/**
 * Exclui um cliente e tudo o que é dele: contratos, contatos, linha do tempo, posts e artes, entregas,
 * relatórios, briefings, solicitações, os logins da área do cliente e os arquivos enviados.
 * Os pagamentos já recebidos continuam em Pagamentos (com o nome do cliente guardado), para não mexer
 * na receita dos meses passados. Pagamentos não recebidos são apagados.
 * Precisa do SQL supabase/migrations/20261211000001_excluir_cliente.sql.
 */
export async function excluirCliente(id: string, nomeDigitado: string): Promise<Estado> {
  await exigirAdmin();
  const supabase = await createClient();
  const { data: cliente } = await supabase.from("clientes").select("id, nome").eq("id", id).maybeSingle();
  if (!cliente) return { erro: "Cliente não encontrado." };
  if (nomeDigitado.trim().toLowerCase() !== String(cliente.nome).trim().toLowerCase()) {
    return { erro: "O nome digitado não confere com o nome do cliente." };
  }

  // 1. Pagamentos recebidos ficam no histórico com o nome do cliente guardado.
  //    Se der erro aqui, o SQL desta funcionalidade ainda não foi rodado: paramos antes de apagar qualquer coisa.
  const { error: erroNome } = await supabase
    .from("pagamentos_clientes")
    .update({ cliente_nome: cliente.nome })
    .eq("cliente_id", id)
    .not("pago_em", "is", null);
  if (erroNome) {
    return { erro: "Falta rodar o SQL “excluir_cliente.sql” no Supabase (SQL Editor) antes de excluir clientes. Nada foi apagado." };
  }
  // 2. Pagamentos não recebidos são apagados.
  const { error: erroPend } = await supabase.from("pagamentos_clientes").delete().eq("cliente_id", id).is("pago_em", null);
  if (erroPend) return { erro: "Não foi possível apagar os pagamentos pendentes do cliente. Nada foi excluído." };

  // 3. Lista os logins da área do cliente antes de apagar (depois o vínculo some).
  const admin = createAdminClient();
  const { data: logins } = await admin.from("profiles").select("id").eq("cliente_id", id).eq("perfil", "cliente");

  // 4. Apaga o cliente. O banco apaga junto contratos, contatos, atividades, posts, entregas, relatórios, briefings e solicitações.
  const { error } = await supabase.from("clientes").delete().eq("id", id);
  if (error) return { erro: "Não foi possível excluir o cliente." };

  // 5. Remove os logins do cliente e os arquivos enviados (artes, entregas, relatórios). Se algo falhar aqui, o cliente já foi excluído.
  for (const l of logins ?? []) await admin.auth.admin.deleteUser(l.id as string);
  await apagarArquivosDoCliente(admin, id);

  revalidatePath("/clientes");
  revalidatePath("/pagamentos");
  revalidatePath("/painel");
  revalidatePath("/hoje");
  revalidatePath("/calendario");
  revalidatePath("/configuracoes");
  redirect("/clientes");
}

/**
 * Anonimiza um cliente inativo (alternativa à exclusão que mantém contrato e pagamentos para o fiscal).
 * Apaga contatos, logins, histórico, conteúdo e arquivos; troca o nome por "Cliente anonimizado".
 */
export async function anonimizarCliente(id: string, nomeDigitado: string): Promise<Estado> {
  await exigirAdmin();
  const supabase = await createClient();
  const { data: cliente } = await supabase.from("clientes").select("id, nome, status").eq("id", id).maybeSingle();
  if (!cliente) return { erro: "Cliente não encontrado." };
  if (cliente.status !== "encerrado") return { erro: "Desative o cliente antes de anonimizar." };
  if (nomeDigitado.trim().toLowerCase() !== String(cliente.nome).trim().toLowerCase()) {
    return { erro: "O nome digitado não confere com o nome do cliente." };
  }
  const r = await anonimizar(supabase, createAdminClient(), id);
  if (r.erro) return r;
  revalidatePath("/clientes");
  revalidatePath(`/clientes/${id}`);
  revalidatePath("/pagamentos");
  return { ok: "Cliente anonimizado." };
}

export async function salvarContrato(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const cliente_id = txt(f, "cliente_id");
  const pacote = txt(f, "pacote");
  if (!cliente_id || !pacote) return { erro: "Informe o pacote." };
  const supabase = await createClient();
  const tipo = txt(f, "tipo") === "avulso" ? "avulso" : "mensal";
  const dados = {
    cliente_id,
    pacote,
    tipo,
    valor_mensal: num(f, "valor_mensal") ?? 0,
    inicio: txt(f, "inicio") ?? new Date().toISOString().slice(0, 10),
    renovacao: tipo === "avulso" ? null : txt(f, "renovacao"),
    ativo: f.get("ativo") === "on",
    dia_vencimento: Math.min(31, Math.max(1, Math.round(num(f, "dia_vencimento") ?? 10))),
  };
  const id = txt(f, "id");
  const { data: salvo, error } = id
    ? await supabase.from("contratos").update(dados).eq("id", id).select("id").single()
    : await supabase.from("contratos").insert(dados).select("id").single();
  if (error || !salvo) return { erro: "Não foi possível salvar o contrato." };

  // Avulso: uma cobrança única em Pagamentos, na data do trabalho.
  if (tipo === "avulso" && dados.valor_mensal > 0) {
    const cobranca = {
      cliente_id,
      contrato_id: salvo.id,
      tipo: "avulso",
      descricao: `Avulso · ${pacote}`,
      valor: dados.valor_mensal,
      vencimento: dados.inicio,
    };
    const { data: existentes } = await supabase.from("pagamentos_clientes").select("id, pago_em").eq("contrato_id", salvo.id);
    const lista = existentes ?? [];
    const aberta = lista.find((p) => !p.pago_em);
    if (aberta) await supabase.from("pagamentos_clientes").update(cobranca).eq("id", aberta.id);
    else if (lista.length === 0) await supabase.from("pagamentos_clientes").insert(cobranca);
  }

  // Mantém a marcação do cliente (mensal ou avulso) de acordo com os contratos ativos.
  const { data: ativos } = await supabase.from("contratos").select("tipo").eq("cliente_id", cliente_id).eq("ativo", true);
  if (ativos && ativos.length > 0) {
    const avulso = !ativos.some((ct) => ct.tipo !== "avulso");
    await supabase.from("clientes").update({ avulso }).eq("id", cliente_id);
  }

  revalidatePath(`/clientes/${cliente_id}`);
  revalidatePath("/clientes");
  revalidatePath("/pagamentos");
  revalidatePath("/painel");
  return { ok: "Contrato salvo." };
}

// ------------------------------------------------------------ Usuários (admin)
export async function criarUsuario(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const email = txt(f, "email");
  const nome = txt(f, "nome") ?? "";
  const perfil = txt(f, "perfil");
  const cliente_id = txt(f, "cliente_id");
  const senha = String(f.get("senha") ?? "");
  if (!email || !perfil) return { erro: "Informe e-mail e perfil." };
  if (!["admin", "equipe", "cliente"].includes(perfil)) return { erro: "Perfil inválido." };
  if (perfil === "cliente" && !cliente_id) return { erro: "Escolha o restaurante deste login." };
  if (senha.length < 8) return { erro: "A senha provisória precisa ter pelo menos 8 caracteres." };

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.createUser({
    email,
    password: senha,
    email_confirm: true,
    user_metadata: { nome },
    app_metadata: { nome, perfil, cliente_id: perfil === "cliente" ? cliente_id : null },
  });
  if (error) {
    return { erro: error.message.includes("already") ? "Já existe um usuário com este e-mail." : "Não foi possível criar o usuário." };
  }
  revalidatePath("/configuracoes");
  return { ok: `Usuário criado. Envie a senha provisória para ${email}; ela pode ser trocada em "Esqueci minha senha".` };
}

export async function removerUsuario(id: string) {
  const usuario = await exigirAdmin();
  if (id === usuario.id) return;
  const admin = createAdminClient();
  await admin.auth.admin.deleteUser(id);
  revalidatePath("/configuracoes");
}

export async function vincularUsuario(id: string, perfil: string, clienteId: string | null) {
  await exigirAdmin();
  if (!["admin", "equipe", "cliente"].includes(perfil)) return { erro: "Perfil inválido." };
  if (perfil === "cliente" && !clienteId) return { erro: "Escolha o restaurante." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ perfil, cliente_id: perfil === "cliente" ? clienteId : null })
    .eq("id", id);
  if (error) return { erro: "Não foi possível salvar." };
  revalidatePath("/configuracoes");
  return { ok: "Salvo." };
}
