import "server-only";
import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DIAS_LINK_PUBLICO, VERSAO_POLITICA, linkExpirado } from "./privacidade";

/** Registra no log de auditoria uma ação que não muda tabela (login, exportação etc.). Nunca derruba a tela se falhar. */
export async function registrarAuditoria(
  supabase: SupabaseClient,
  acao: string,
  tabela?: string | null,
  registroId?: string | null,
  detalhe?: string | null,
) {
  const { error } = await supabase.rpc("registrar_auditoria", {
    p_acao: acao,
    p_tabela: tabela ?? null,
    p_registro_id: registroId ?? null,
    p_detalhe: detalhe ?? null,
  });
  if (error) console.error("Auditoria não registrada (falta rodar lgpd.sql?):", error.message);
}

/** Apaga do Storage todos os arquivos do cliente (artes, entregas e relatórios). */
export async function apagarArquivosDoCliente(admin: SupabaseClient, clienteId: string) {
  for (const bucket of ["artes", "entregas", "relatorios"]) {
    const { data: pastas } = await admin.storage.from(bucket).list(clienteId, { limit: 1000 });
    const caminhos: string[] = [];
    for (const item of pastas ?? []) {
      if (item.id) {
        caminhos.push(`${clienteId}/${item.name}`);
        continue;
      }
      const { data: arquivos } = await admin.storage.from(bucket).list(`${clienteId}/${item.name}`, { limit: 1000 });
      for (const a of arquivos ?? []) caminhos.push(`${clienteId}/${item.name}/${a.name}`);
    }
    for (let i = 0; i < caminhos.length; i += 100) await admin.storage.from(bucket).remove(caminhos.slice(i, i + 100));
  }
}

/**
 * Anonimiza um cliente: remove os logins da área do cliente e os arquivos, e chama a função
 * anonimizar_cliente do banco (apaga contatos, histórico, conteúdo; guarda contrato e pagamentos sem nome).
 * `supabase` é quem chama a função no banco: o cliente do administrador logado ou o de serviço (rotina mensal).
 */
export async function anonimizarCliente(supabase: SupabaseClient, admin: SupabaseClient, clienteId: string): Promise<{ erro?: string }> {
  const { data: logins } = await admin.from("profiles").select("id").eq("cliente_id", clienteId).eq("perfil", "cliente");
  const { error } = await supabase.rpc("anonimizar_cliente", { p_cliente_id: clienteId });
  if (error) return { erro: error.message.includes("function") ? "Falta rodar o SQL lgpd.sql no Supabase." : "Não foi possível anonimizar." };
  for (const tabela of ["tarefas_dia", "sessoes"]) {
    const { error: erroTabela } = await admin.from(tabela).delete().eq("cliente_id", clienteId);
    // PGRST205 = tabela ainda não criada (falta rodar o SQL dela): não há o que apagar
    if (erroTabela && erroTabela.code !== "PGRST205") console.error(`Dados do cliente não apagados de ${tabela} na anonimização:`, erroTabela.message);
  }
  for (const l of logins ?? []) await admin.auth.admin.deleteUser(l.id as string);
  await apagarArquivosDoCliente(admin, clienteId);
  return {};
}

const semToken = (linhas: Record<string, unknown>[] | null) =>
  (linhas ?? []).map((l) => Object.fromEntries(Object.entries(l).filter(([k]) => k !== "token" && k !== "ip_hash")));

/** Todos os dados de um cliente, para entregar ao titular (LGPD, art. 18, II e V). */
export async function exportarDadosCliente(admin: SupabaseClient, clienteId: string, incluirInterno = true) {
  const [cliente, contatos, contratos, leads, atividades, posts, relatorios, entregas, briefings, solicitacoes, propostas, pagamentos, logins, tarefasDia, sessoes] =
    await Promise.all([
      admin.from("clientes").select("*").eq("id", clienteId).maybeSingle(),
      admin.from("contatos").select("*").eq("cliente_id", clienteId),
      admin.from("contratos").select("*").eq("cliente_id", clienteId),
      admin.from("leads").select("*").eq("cliente_id", clienteId),
      admin.from("atividades").select("*").eq("cliente_id", clienteId).order("created_at"),
      admin.from("posts").select("*, versoes:versoes_arte(numero, arquivo_path, decisao, comentario_cliente, decidido_em, created_at)").eq("cliente_id", clienteId).order("data_publicacao"),
      admin.from("relatorios").select("*").eq("cliente_id", clienteId),
      admin.from("entregas").select("*, arquivos:entrega_arquivos(nome, arquivo_path, tamanho, tipo, created_at)").eq("cliente_id", clienteId),
      admin.from("briefings").select("*").eq("cliente_id", clienteId),
      admin.from("solicitacoes").select("*").eq("cliente_id", clienteId),
      admin.from("propostas").select("*, itens:proposta_itens(*)").eq("cliente_id", clienteId),
      admin.from("pagamentos_clientes").select("*").eq("cliente_id", clienteId),
      admin.from("profiles").select("id, nome, email, perfil, created_at").eq("cliente_id", clienteId),
      admin.from("tarefas_dia").select("*").eq("cliente_id", clienteId).order("data"),
      admin.from("sessoes").select("*").eq("cliente_id", clienteId).order("data"),
    ]);
  return {
    gerado_em: new Date().toISOString(),
    versao_politica: VERSAO_POLITICA,
    controlador: "Umami Estúdio Criativo",
    cliente: cliente.data,
    contatos: contatos.data ?? [],
    contratos: contratos.data ?? [],
    pagamentos: pagamentos.data ?? [],
    propostas: semToken(propostas.data),
    briefings: semToken(briefings.data),
    solicitacoes: solicitacoes.data ?? [],
    posts: posts.data ?? [],
    entregas: semToken(entregas.data),
    relatorios: semToken(relatorios.data),
    ...(incluirInterno ? { logins_area_do_cliente: logins.data ?? [], leads: leads.data ?? [], historico: atividades.data ?? [], tarefas_dia: tarefasDia.data ?? [], sessoes: sessoes.data ?? [] } : {}),
  };
}

const digitos = (s: string | null | undefined) => (s ?? "").replace(/\D/g, "");

/**
 * Procura uma pessoa (titular) por e-mail ou telefone em contatos, leads, logins e briefings públicos.
 * Compara o telefone só pelos números, então "(71) 99999-9999" acha "71999999999".
 */
export async function buscarTitular(admin: SupabaseClient, termo: string) {
  const t = termo.trim().toLowerCase();
  const tel = digitos(t);
  const porEmail = t.includes("@");
  if (!porEmail && tel.length < 8) return null;

  const [contatos, leads, logins, briefings] = await Promise.all([
    admin.from("contatos").select("*, cliente:clientes(id, nome)").limit(5000),
    admin.from("leads").select("*").limit(5000),
    admin.from("profiles").select("id, nome, email, perfil, cliente_id, created_at").limit(5000),
    admin.from("briefings").select("id, lead_id, cliente_id, tipo, respostas, created_at").is("enviado_por", null).limit(5000),
  ]);

  // Telefone: um termina com o outro (assim "+55 71 9…" acha "(71) 9…" e vice-versa)
  const mesmoFone = (fone: string) => {
    const d = digitos(fone);
    return d.length >= 8 && (d.endsWith(tel) || tel.endsWith(d));
  };
  const bate = (email: string | null | undefined, fone: string | null | undefined) =>
    porEmail ? (email ?? "").trim().toLowerCase() === t : mesmoFone(fone ?? "");

  const contatosAchados = (contatos.data ?? []).filter((c) => bate(c.email as string, c.whatsapp as string));
  const leadsAchados = (leads.data ?? []).filter((l) => bate(l.email as string, l.whatsapp as string));
  const loginsAchados = (logins.data ?? []).filter((p) => porEmail && (p.email as string)?.toLowerCase() === t);
  const briefingsAchados = (briefings.data ?? []).filter((b) => {
    const contato = String((b.respostas as Record<string, unknown>)?._contato ?? "").toLowerCase();
    return porEmail ? contato.includes(t) : contato.split("·").some((parte) => mesmoFone(parte));
  });

  const leadIds = leadsAchados.map((l) => l.id as string);
  const { data: propostas } = leadIds.length
    ? await admin.from("propostas").select("*, itens:proposta_itens(*)").in("lead_id", leadIds)
    : { data: [] };

  return {
    contatos: contatosAchados,
    leads: leadsAchados,
    logins: loginsAchados,
    briefings: briefingsAchados,
    propostas: semToken(propostas),
  };
}

type TabelaLink = "entregas" | "relatorios";

/**
 * Garante que o link público esteja válido antes de mandar por e-mail: renova o prazo e,
 * se já tiver vencido, troca o link (o antigo deixa de abrir). Devolve o token a usar.
 */
export async function garantirLinkValido(supabase: SupabaseClient, tabela: TabelaLink, id: string, forcarNovo = false) {
  const { data } = await supabase.from(tabela).select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  const expiraEm = new Date(Date.now() + DIAS_LINK_PUBLICO * 86400000).toISOString();
  const trocar = forcarNovo || linkExpirado(data.link_expira_em as string | null);
  const token = trocar ? randomBytes(32).toString("hex") : (data.token as string);
  const { error } = await supabase.from(tabela).update(trocar ? { token, link_expira_em: expiraEm } : { link_expira_em: expiraEm }).eq("id", id);
  // Sem o SQL lgpd.sql aplicado a coluna não existe: segue com o link de sempre.
  if (error) return data.token as string;
  if (trocar) await registrarAuditoria(supabase, "link_renovado", tabela, id);
  return token;
}
