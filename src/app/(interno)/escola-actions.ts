"use server";

import { revalidatePath } from "next/cache";
import { exigirAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { EMAIL, UUID, alunoPorEmail, cancelarPedido, confirmarPedido, reenviarAcesso, type TipoProduto } from "@/lib/cursos";

type Estado = { erro?: string; ok?: string } | undefined;

const txt = (f: FormData, k: string, max = 5000) => {
  const v = String(f.get(k) ?? "").trim().slice(0, max);
  return v === "" ? null : v;
};
const num = (v: string | null) => {
  if (v == null) return null;
  const limpo = v.replace(/[R$\s]/g, "");
  const n = Number(limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo);
  return Number.isFinite(n) ? n : null;
};
const paraSlug = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

// Endereços que já são páginas da vitrine
const RESERVADOS = new Set(["acesso", "obrigado", "baixar", "privacidade", "reembolso"]);

function atualizar() {
  revalidatePath("/escola");
  revalidatePath("/cursos", "layout");
}

export async function salvarProduto(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const id = txt(f, "id");
  const titulo = txt(f, "titulo", 200);
  if (!titulo) return { erro: "Informe o título." };
  const slug = paraSlug(txt(f, "slug", 120) ?? titulo);
  if (!slug) return { erro: "Informe um endereço válido (só letras, números e hífen)." };
  if (RESERVADOS.has(slug)) return { erro: `O endereço "${slug}" é reservado. Escolha outro.` };
  const tipo = (txt(f, "tipo") ?? "pdf") as TipoProduto;
  if (!["pdf", "pacote", "hotmart"].includes(tipo)) return { erro: "Tipo inválido." };
  const preco = num(txt(f, "preco")) ?? 0;
  if (preco < 0) return { erro: "Preço inválido." };
  if (preco > 0 && preco < 1 && tipo !== "hotmart") return { erro: "O Mercado Pago não aceita cobranças abaixo de R$ 1,00." };
  const precoDe = num(txt(f, "preco_de"));
  const link = txt(f, "link_hotmart", 500);
  if (tipo === "hotmart" && link && !link.startsWith("https://")) return { erro: "O link da Hotmart precisa começar com https://" };
  const itens = f.getAll("itens_pacote").map(String).filter((v) => UUID.test(v) && v !== id);
  if (tipo === "pacote" && itens.length < 2) return { erro: "Marque pelo menos 2 e-books para o pacote." };

  const dados = {
    titulo,
    slug,
    subtitulo: txt(f, "subtitulo", 300),
    descricao: txt(f, "descricao", 10000),
    numero: txt(f, "numero", 10),
    linha: txt(f, "linha", 80),
    tipo,
    preco,
    preco_de: precoDe,
    link_hotmart: tipo === "hotmart" ? link : null,
    itens_pacote: tipo === "pacote" ? itens : [],
    marca_dagua: f.get("marca_dagua") === "on",
    publicado: f.get("publicado") === "on",
    ordem: Math.round(num(txt(f, "ordem")) ?? 0),
  };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("cursos_produtos").update(dados).eq("id", id) : await supabase.from("cursos_produtos").insert(dados);
  if (error) {
    if (error.code === "23505") return { erro: `Já existe um produto com o endereço "${slug}".` };
    return { erro: "Não foi possível salvar. Tente de novo." };
  }
  atualizar();
  return { ok: id ? "Produto atualizado." : "Produto criado. Agora envie a capa e o PDF em Editar." };
}

export async function definirCapa(produtoId: string, caminho: string): Promise<Estado> {
  await exigirAdmin();
  const supabase = await createClient();
  const { data: antigo } = await supabase.from("cursos_produtos").select("capa_path").eq("id", produtoId).single();
  const { error } = await supabase.from("cursos_produtos").update({ capa_path: caminho }).eq("id", produtoId);
  if (error) return { erro: "Não foi possível salvar a capa." };
  if (antigo?.capa_path) await supabase.storage.from("cursos-capas").remove([antigo.capa_path as string]);
  atualizar();
  return { ok: "Capa atualizada." };
}

export async function definirArquivo(produtoId: string, caminho: string, info: { nome: string }): Promise<Estado> {
  await exigirAdmin();
  if (!caminho.toLowerCase().endsWith(".pdf")) return { erro: "Envie um arquivo PDF." };
  const supabase = await createClient();
  const { data: antigo } = await supabase.from("cursos_produtos").select("arquivo_path").eq("id", produtoId).single();
  const { error } = await supabase.from("cursos_produtos").update({ arquivo_path: caminho, arquivo_nome: info.nome }).eq("id", produtoId);
  if (error) return { erro: "Não foi possível salvar o PDF." };
  // Versão nova: as cópias com marca d'água são refeitas no próximo download
  const { data: copias } = await supabase.from("cursos_acessos").select("copia_path").eq("produto_id", produtoId).not("copia_path", "is", null);
  await supabase.from("cursos_acessos").update({ copia_path: null }).eq("produto_id", produtoId);
  const remover = [...(copias ?? []).map((c) => c.copia_path as string), ...(antigo?.arquivo_path ? [antigo.arquivo_path as string] : [])];
  if (remover.length) await supabase.storage.from("cursos-arquivos").remove(remover);
  atualizar();
  return { ok: "PDF atualizado. Quem já comprou recebe a versão nova no próximo download." };
}

export async function excluirProduto(id: string): Promise<Estado> {
  await exigirAdmin();
  const supabase = await createClient();
  const { count } = await supabase.from("cursos_acessos").select("produto_id", { count: "exact", head: true }).eq("produto_id", id);
  if ((count ?? 0) > 0) return { erro: "Este produto já tem alunos. Para tirar da vitrine sem cortar o acesso deles, desmarque “Publicado”." };
  const { data: p } = await supabase.from("cursos_produtos").select("capa_path, arquivo_path").eq("id", id).single();
  const { error } = await supabase.from("cursos_produtos").delete().eq("id", id);
  if (error) return { erro: "Não foi possível excluir." };
  if (p?.capa_path) await supabase.storage.from("cursos-capas").remove([p.capa_path as string]);
  if (p?.arquivo_path) await supabase.storage.from("cursos-arquivos").remove([p.arquivo_path as string]);
  atualizar();
  return { ok: "Produto excluído." };
}

export async function salvarPagina(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const whatsapp = (txt(f, "whatsapp", 30) ?? "").replace(/\D/g, "");
  if (whatsapp && whatsapp.length < 12) return { erro: "WhatsApp: use o formato 55 + DDD + número (ex.: 5571999999999)." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("cursos_pagina")
    .update({
      titulo: txt(f, "titulo", 200) ?? "Cursos e e-books da Umami",
      subtitulo: txt(f, "subtitulo", 400) ?? "",
      sobre: txt(f, "sobre") ?? "",
      numeros: txt(f, "numeros") ?? "",
      para_quem: txt(f, "para_quem") ?? "",
      faq: txt(f, "faq", 20000) ?? "",
      whatsapp: whatsapp || null,
      instagram: txt(f, "instagram", 60),
    })
    .eq("id", 1);
  if (error) return { erro: "Não foi possível salvar." };
  atualizar();
  return { ok: "Página atualizada." };
}

export async function marcarReembolsado(pedidoId: string): Promise<Estado> {
  await exigirAdmin();
  if (!UUID.test(pedidoId)) return { erro: "Pedido inválido." };
  await cancelarPedido(pedidoId, "reembolsado");
  atualizar();
  return { ok: "Pedido marcado como reembolsado e acesso retirado. Faça a devolução do dinheiro no painel do Mercado Pago." };
}

/** Libera um material de presente (parcerias, sorteios, alunos de workshop). */
export async function liberarCortesia(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const email = (txt(f, "email", 200) ?? "").toLowerCase();
  const nome = txt(f, "nome", 120);
  const produtoId = txt(f, "produto_id", 40) ?? "";
  if (!EMAIL.test(email) || !nome) return { erro: "Informe nome e e-mail." };
  if (!UUID.test(produtoId)) return { erro: "Escolha o material." };
  const supabase = await createClient();
  const { data: produto } = await supabase.from("cursos_produtos").select("id, titulo, tipo").eq("id", produtoId).single();
  if (!produto || produto.tipo === "hotmart") return { erro: "Escolha um e-book ou pacote." };
  const r = await alunoPorEmail(email, nome, txt(f, "whatsapp", 40));
  if (!r) return { erro: "Não foi possível cadastrar o aluno." };
  const { data: pedido, error } = await supabase
    .from("cursos_pedidos")
    .insert({ aluno_id: r.aluno.id, produto_id: produto.id, titulo: produto.titulo, valor: 0, status: "pendente", metodo: "cortesia" })
    .select("id")
    .single();
  if (error || !pedido) return { erro: "Não foi possível liberar." };
  await confirmarPedido(pedido.id as string);
  atualizar();
  return { ok: `Liberado para ${email}. O link da área do aluno foi enviado por e-mail.` };
}

export async function reenviarAcessoAluno(email: string): Promise<Estado> {
  await exigirAdmin();
  const enviado = await reenviarAcesso(email, true);
  return enviado ? { ok: "E-mail enviado." } : { erro: "Não foi possível enviar (confira se o Resend está configurado)." };
}
