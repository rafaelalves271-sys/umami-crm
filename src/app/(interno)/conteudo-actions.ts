"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirEquipe } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { enviarEmail, modeloEmail, urlDoSistema } from "@/lib/email";
import type { StatusPost, StatusSolicitacao } from "@/lib/tipos";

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

  const [{ data: cliente }, { data: logins }] = await Promise.all([
    supabase.from("clientes").select("nome").eq("id", clienteId).single(),
    supabase.from("profiles").select("email").eq("cliente_id", clienteId).eq("perfil", "cliente"),
  ]);
  await supabase.from("atividades").insert({ cliente_id: clienteId, tipo: "nota", descricao: `Relatório de ${mes.split("-").reverse().join("/")} publicado`, concluida_em: new Date().toISOString() });
  await enviarEmail({
    para: (logins ?? []).map((l) => l.email as string).filter(Boolean),
    assunto: `Seu relatório mensal está disponível`,
    html: modeloEmail(
      "Relatório do mês publicado",
      `O relatório de ${mes.split("-").reverse().join("/")} ${cliente?.nome ? `do ${cliente.nome} ` : ""}já está na sua área do cliente.`,
      { rotulo: "Ver relatório", url: `${urlDoSistema()}/portal/relatorios` },
    ),
  });
  revalidarCliente(clienteId);
  return { ok: "Relatório publicado." };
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
