"use server";

import { revalidatePath } from "next/cache";
import { emailsDoCliente } from "@/lib/pagamentos";
import { nomeMes } from "@/lib/rotulos";
import { redirect } from "next/navigation";
import { exigirEquipe } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { enviarEmail, modeloEmail, urlDoSistema } from "@/lib/email";
import type { StatusPost, StatusSolicitacao } from "@/lib/tipos";
import { garantirLinkValido } from "@/lib/privacidade-servidor";

type Estado = { erro?: string; ok?: string } | undefined;

const txt = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};

function revalidarCliente(clienteId: string) {
  revalidatePath(`/clientes/${clienteId}`, "layout");
  revalidatePath("/calendario");
  revalidatePath("/hoje");
  revalidatePath("/portal", "layout");
}

// ------------------------------------------------------------ Posts
export async function criarPost(_: Estado, f: FormData): Promise<Estado> {
  await exigirEquipe();
  const cliente_id = txt(f, "cliente_id");
  const titulo = txt(f, "titulo");
  const data = txt(f, "data_publicacao");
  if (!cliente_id || !titulo || !data) return { erro: "Informe restaurante, título e data." };
  const supabase = await createClient();
  const { data: post, error } = await supabase
    .from("posts")
    .insert({
      cliente_id,
      titulo,
      data_publicacao: data,
      formato: txt(f, "formato") ?? "feed",
      legenda: txt(f, "legenda"),
      prazo_aprovacao: txt(f, "prazo_aprovacao"),
    })
    .select("id")
    .single();
  if (error) return { erro: "Não foi possível criar o post." };
  revalidarCliente(cliente_id);
  if (f.get("abrir") === "1") redirect(`/clientes/${cliente_id}/posts/${post.id}`);
  return { ok: "Post criado." };
}

export async function atualizarPost(_: Estado, f: FormData): Promise<Estado> {
  await exigirEquipe();
  const id = txt(f, "id");
  const cliente_id = txt(f, "cliente_id");
  if (!id || !cliente_id) return { erro: "Post inválido." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("posts")
    .update({
      titulo: txt(f, "titulo") ?? undefined,
      data_publicacao: txt(f, "data_publicacao") ?? undefined,
      formato: txt(f, "formato") ?? "feed",
      legenda: txt(f, "legenda"),
      prazo_aprovacao: txt(f, "prazo_aprovacao"),
      status: (txt(f, "status") as StatusPost | null) ?? undefined,
    })
    .eq("id", id);
  if (error) return { erro: "Não foi possível salvar." };
  revalidarCliente(cliente_id);
  return { ok: "Post salvo." };
}

export async function excluirPost(id: string, clienteId: string) {
  await exigirEquipe();
  const supabase = await createClient();
  const { data: versoes } = await supabase.from("versoes_arte").select("arquivo_path").eq("post_id", id);
  if (versoes?.length) await supabase.storage.from("artes").remove(versoes.map((v) => v.arquivo_path as string));
  await supabase.from("posts").delete().eq("id", id);
  revalidarCliente(clienteId);
  redirect(`/clientes/${clienteId}?aba=conteudo`);
}

/** Chamado depois que o navegador enviou o arquivo ao Storage. Cria a versão e pede aprovação ao cliente. */
export async function registrarVersao(postId: string, caminho: string) {
  await exigirEquipe();
  const supabase = await createClient();
  const { data: post } = await supabase.from("posts").select("id, cliente_id, titulo, data_publicacao, prazo_aprovacao").eq("id", postId).single();
  if (!post || !caminho.startsWith(`${post.cliente_id}/`)) return { erro: "Arquivo inválido." };

  const { data: ultima } = await supabase
    .from("versoes_arte")
    .select("numero")
    .eq("post_id", postId)
    .order("numero", { ascending: false })
    .limit(1)
    .maybeSingle();
  const numero = (ultima?.numero ?? 0) + 1;

  const { error } = await supabase.from("versoes_arte").insert({ post_id: postId, numero, arquivo_path: caminho });
  if (error) return { erro: "Não foi possível registrar a arte." };
  await supabase.from("posts").update({ status: "aguardando_aprovacao" }).eq("id", postId);

  // Avisa os logins do restaurante
  const { data: logins } = await supabase.from("profiles").select("email").eq("cliente_id", post.cliente_id).eq("perfil", "cliente");
  await enviarEmail({
    para: (logins ?? []).map((l) => l.email as string).filter(Boolean),
    assunto: `Arte para aprovar: ${post.titulo}`,
    html: modeloEmail(
      numero === 1 ? "Tem arte nova para você aprovar" : `Nova versão de "${post.titulo}" para aprovar`,
      `O post "${post.titulo}" está pronto para a sua aprovação.${post.prazo_aprovacao ? ` Prazo: ${post.prazo_aprovacao.split("-").reverse().join("/")}.` : ""}`,
      { rotulo: "Ver e aprovar", url: `${urlDoSistema()}/portal/posts/${postId}` },
    ),
  });

  revalidarCliente(post.cliente_id as string);
  return { ok: `Versão ${numero} enviada para aprovação.` };
}

// ------------------------------------------------------------ Relatórios
export async function registrarRelatorio(clienteId: string, mes: string, caminho: string, resumo: string) {
  await exigirEquipe();
  if (!/^\d{4}-\d{2}$/.test(mes) || !caminho.startsWith(`${clienteId}/`)) return { erro: "Dados inválidos." };
  const supabase = await createClient();
  const { data: antigo } = await supabase.from("relatorios").select("arquivo_path").eq("cliente_id", clienteId).eq("mes", `${mes}-01`).maybeSingle();
  const { error } = await supabase
    .from("relatorios")
    .upsert({ cliente_id: clienteId, mes: `${mes}-01`, arquivo_path: caminho, resumo: resumo.trim() || null }, { onConflict: "cliente_id,mes" });
  if (error) return { erro: "Não foi possível publicar o relatório." };
  if (antigo && antigo.arquivo_path !== caminho) await supabase.storage.from("relatorios").remove([antigo.arquivo_path as string]);

  await supabase.from("atividades").insert({ cliente_id: clienteId, tipo: "nota", descricao: `Relatório de ${mes.split("-").reverse().join("/")} publicado`, concluida_em: new Date().toISOString() });
  // Aviso automático ao publicar
  const { data: novo } = await supabase.from("relatorios").select("id").eq("cliente_id", clienteId).eq("mes", `${mes}-01`).single();
  const aviso = novo ? await enviarAvisoRelatorio(novo.id as string) : { erro: "" };
  revalidarCliente(clienteId);
  return aviso.ok ? { ok: `Relatório publicado. ${aviso.ok}` } : { ok: `Relatório publicado, mas o cliente não foi avisado: ${aviso.erro}` };
}

/** Manda (ou reenvia) o e-mail do relatório para os contatos e logins do cliente, com link que abre sem login. */
async function enviarAvisoRelatorio(relatorioId: string): Promise<{ ok?: string; erro?: string }> {
  const supabase = await createClient();
  const { data: r } = await supabase.from("relatorios").select("cliente_id, mes, token, resumo").eq("id", relatorioId).single();
  if (!r) return { erro: "Relatório não encontrado." };
  if (!process.env.RESEND_API_KEY) return { erro: "avisos por e-mail ainda não estão ligados (falta a chave do Resend)." };
  const emails = await emailsDoCliente(r.cliente_id as string);
  if (!emails.length) return { erro: "nenhum e-mail cadastrado. Adicione um na aba Contatos ou copie o link e mande pelo WhatsApp." };
  const { data: cliente } = await supabase.from("clientes").select("nome").eq("id", r.cliente_id).single();
  const token = (await garantirLinkValido(supabase, "relatorios", relatorioId)) ?? r.token;
  const mesTexto = nomeMes((r.mes as string).slice(0, 7));
  await enviarEmail({
    para: emails,
    assunto: `Seu relatório de ${mesTexto} está disponível`,
    html: modeloEmail(
      "Relatório do mês publicado",
      `O relatório de ${mesTexto}${cliente?.nome ? ` do ${cliente.nome}` : ""} já está pronto.${r.resumo ? ` ${r.resumo}` : ""}`,
      { rotulo: "Ver relatório", url: `${urlDoSistema()}/r/${token}` },
    ),
  });
  await supabase.from("relatorios").update({ avisado_em: new Date().toISOString() }).eq("id", relatorioId);
  await supabase.from("atividades").insert({ cliente_id: r.cliente_id, tipo: "email", descricao: `Aviso do relatório de ${mesTexto} enviado`, concluida_em: new Date().toISOString() });
  return { ok: `Aviso enviado para ${emails.length} e-mail(s).` };
}

export async function avisarRelatorio(relatorioId: string) {
  await exigirEquipe();
  const r = await enviarAvisoRelatorio(relatorioId);
  const { data } = await (await createClient()).from("relatorios").select("cliente_id").eq("id", relatorioId).maybeSingle();
  if (data) revalidarCliente(data.cliente_id as string);
  return r.ok ? r : { erro: `Não enviado: ${r.erro}` };
}

// ------------------------------------------------------------ Solicitações
export async function atualizarSolicitacao(id: string, clienteId: string, status: StatusSolicitacao) {
  const usuario = await exigirEquipe();
  const supabase = await createClient();
  await supabase.from("solicitacoes").update({ status, responsavel_id: usuario.id }).eq("id", id);
  revalidarCliente(clienteId);
}

export async function criarSolicitacaoInterna(_: Estado, f: FormData): Promise<Estado> {
  await exigirEquipe();
  const cliente_id = txt(f, "cliente_id");
  const titulo = txt(f, "titulo");
  if (!cliente_id || !titulo) return { erro: "Descreva a solicitação." };
  const supabase = await createClient();
  const { error } = await supabase.from("solicitacoes").insert({ cliente_id, titulo, descricao: txt(f, "descricao"), status: "aberta" });
  if (error) return { erro: "Não foi possível salvar." };
  revalidarCliente(cliente_id);
  return { ok: "Solicitação registrada." };
}

// ------------------------------------------------------------ Entregas (fotos e vídeos finais)
export async function criarEntrega(_: Estado, f: FormData): Promise<Estado> {
  await exigirEquipe();
  const cliente_id = txt(f, "cliente_id");
  const titulo = txt(f, "titulo");
  const link = txt(f, "link_externo");
  if (!cliente_id || !titulo) return { erro: "Dê um título à entrega." };
  if (!link) return { erro: "Cole o link da pasta no Google Drive." };
  if (link && !/^https?:\/\//i.test(link)) return { erro: "O link precisa começar com https://" };
  const supabase = await createClient();
  const { error } = await supabase.from("entregas").insert({ cliente_id, titulo, descricao: txt(f, "descricao"), link_externo: link });
  if (error) return { erro: "Não foi possível criar a entrega." };
  revalidarCliente(cliente_id);
  return { ok: "Entrega criada e já visível na área do cliente." };
}

export async function registrarArquivoEntrega(entregaId: string, caminho: string, info: { nome: string; tamanho: number; tipo: string }) {
  await exigirEquipe();
  const supabase = await createClient();
  const { data: entrega } = await supabase.from("entregas").select("cliente_id").eq("id", entregaId).single();
  if (!entrega || !caminho.startsWith(`${entrega.cliente_id}/`)) return { erro: "Arquivo inválido." };
  const { error } = await supabase.from("entrega_arquivos").insert({
    entrega_id: entregaId,
    arquivo_path: caminho,
    nome: info.nome.slice(0, 200),
    tamanho: info.tamanho,
    tipo: info.tipo || null,
  });
  if (error) return { erro: "Não foi possível registrar." };
  revalidarCliente(entrega.cliente_id as string);
  return { ok: "ok" };
}

export async function avisarEntrega(entregaId: string) {
  await exigirEquipe();
  const supabase = await createClient();
  const { data: entrega } = await supabase.from("entregas").select("cliente_id, titulo, token").eq("id", entregaId).single();
  if (!entrega) return { erro: "Entrega não encontrada." };
  if (!process.env.RESEND_API_KEY) return { erro: "Avisos por e-mail ainda não estão ligados (falta a chave do Resend)." };
  // Contatos com e-mail (aba Contatos) + logins da área do cliente. O link abre as fotos sem precisar de login.
  const emails = await emailsDoCliente(entrega.cliente_id as string);
  if (!emails.length) return { erro: "Nenhum e-mail cadastrado. Adicione um na aba Contatos ou use “Copiar link das fotos” e mande pelo WhatsApp." };
  const token = (await garantirLinkValido(supabase, "entregas", entregaId)) ?? entrega.token;
  await enviarEmail({
    para: emails,
    assunto: `Material pronto: ${entrega.titulo}`,
    html: modeloEmail("Seu material está pronto", `"${entrega.titulo}" já está disponível para ver e baixar.`, {
      rotulo: "Ver e baixar as fotos",
      url: `${urlDoSistema()}/e/${token}`,
    }),
  });
  await supabase.from("atividades").insert({ cliente_id: entrega.cliente_id, tipo: "email", descricao: `Aviso de entrega enviado: ${entrega.titulo}`, concluida_em: new Date().toISOString() });
  return { ok: `Aviso enviado para ${emails.length} contato(s).` };
}

/** Gera um link público novo (o anterior para de abrir) válido por mais 90 dias. */
export async function renovarLinkPublico(tabela: "entregas" | "relatorios", id: string): Promise<{ ok?: string; erro?: string }> {
  await exigirEquipe();
  if (tabela !== "entregas" && tabela !== "relatorios") return { erro: "Inválido." };
  const supabase = await createClient();
  const { data } = await supabase.from(tabela).select("cliente_id").eq("id", id).maybeSingle();
  if (!data) return { erro: "Não encontrado." };
  await garantirLinkValido(supabase, tabela, id, true);
  revalidarCliente(data.cliente_id as string);
  return { ok: "Novo link gerado. O anterior não abre mais." };
}

export async function excluirArquivoEntrega(id: string) {
  await exigirEquipe();
  const supabase = await createClient();
  const { data } = await supabase.from("entrega_arquivos").select("arquivo_path, entrega:entregas!entrega_arquivos_entrega_id_fkey(cliente_id)").eq("id", id).single();
  if (!data) return;
  await supabase.storage.from("entregas").remove([data.arquivo_path as string]);
  await supabase.from("entrega_arquivos").delete().eq("id", id);
  const entrega = data.entrega as unknown as { cliente_id: string } | null;
  if (entrega) revalidarCliente(entrega.cliente_id);
}

export async function excluirEntrega(id: string) {
  await exigirEquipe();
  const supabase = await createClient();
  const [{ data: entrega }, { data: arquivos }] = await Promise.all([
    supabase.from("entregas").select("cliente_id").eq("id", id).single(),
    supabase.from("entrega_arquivos").select("arquivo_path").eq("entrega_id", id),
  ]);
  if (arquivos?.length) await supabase.storage.from("entregas").remove(arquivos.map((a) => a.arquivo_path as string));
  await supabase.from("entregas").delete().eq("id", id);
  if (entrega) revalidarCliente(entrega.cliente_id as string);
}

// ------------------------------------------------------------ Tarefas de produção
export async function criarTarefa(_: Estado, f: FormData): Promise<Estado> {
  await exigirEquipe();
  const post_id = txt(f, "post_id");
  const cliente_id = txt(f, "cliente_id");
  const etapa = txt(f, "etapa");
  if (!post_id || !cliente_id || !etapa) return { erro: "Escolha a etapa." };
  const supabase = await createClient();
  const { error } = await supabase.from("tarefas").insert({ post_id, etapa, responsavel_id: txt(f, "responsavel_id"), prazo: txt(f, "prazo") });
  if (error) return { erro: "Não foi possível criar a tarefa." };
  revalidarCliente(cliente_id);
  return { ok: "Tarefa criada." };
}

export async function alternarTarefa(id: string, concluida: boolean) {
  await exigirEquipe();
  const supabase = await createClient();
  await supabase.from("tarefas").update({ concluida_em: concluida ? new Date().toISOString() : null }).eq("id", id);
  revalidatePath("/hoje");
  revalidatePath("/clientes", "layout");
}

export async function excluirTarefa(id: string) {
  await exigirEquipe();
  const supabase = await createClient();
  await supabase.from("tarefas").delete().eq("id", id);
  revalidatePath("/clientes", "layout");
  revalidatePath("/hoje");
}
