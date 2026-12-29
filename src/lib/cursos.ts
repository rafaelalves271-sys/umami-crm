import "server-only";
import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import { createAdminClient } from "./supabase/server";
import { enviarEmail, modeloEmail, urlDoSistema } from "./email";

export type TipoProduto = "pdf" | "pacote" | "hotmart";

export type ProdutoCurso = {
  id: string;
  slug: string;
  titulo: string;
  subtitulo: string | null;
  descricao: string | null;
  numero: string | null;
  linha: string | null;
  tipo: TipoProduto;
  preco: number;
  preco_de: number | null;
  capa_path: string | null;
  arquivo_path: string | null;
  arquivo_nome: string | null;
  link_hotmart: string | null;
  itens_pacote: string[];
  marca_dagua: boolean;
  publicado: boolean;
  ordem: number;
  created_at: string;
};

export type PaginaCursos = {
  titulo: string;
  subtitulo: string;
  sobre: string;
  numeros: string;
  para_quem: string;
  faq: string;
  whatsapp: string | null;
  instagram: string | null;
};

export type AlunoCurso = { id: string; email: string; nome: string; whatsapp: string | null; token: string };

export const TIPOS_PRODUTO: Record<TipoProduto, string> = {
  pdf: "E-book em PDF",
  pacote: "Pacote de e-books",
  hotmart: "Curso na Hotmart",
};

/** Limite de downloads por aluno em 24 horas (todos os e-books somados). */
export const LIMITE_DOWNLOADS_DIA = 20;

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const TOKEN = /^[a-f0-9]{64}$/;
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const gratuito = (p: Pick<ProdutoCurso, "preco" | "tipo">) => p.tipo !== "hotmart" && Number(p.preco) === 0;

/** Endereço público da vitrine. Com subdomínio próprio (CURSOS_HOST), as páginas ficam na raiz dele. */
export function urlCursos(caminho = "") {
  const host = process.env.CURSOS_HOST;
  const limpo = caminho.replace(/^\/+/, "");
  if (host) return `https://${host}/${limpo}`.replace(/\/$/, "");
  return `${urlDoSistema()}/cursos${limpo ? `/${limpo}` : ""}`;
}

export function urlCapa(path: string | null) {
  if (!path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/cursos-capas/${path}`;
}

const PADRAO_PAGINA: PaginaCursos = {
  titulo: "Aprenda a fotografar comida que dá fome",
  subtitulo: "E-books e cursos práticos da Umami Estúdio Criativo.",
  sobre: "",
  numeros: "",
  para_quem: "",
  faq: "",
  whatsapp: null,
  instagram: null,
};

export async function lerPagina(): Promise<PaginaCursos> {
  const { data } = await createAdminClient().from("cursos_pagina").select("*").eq("id", 1).maybeSingle();
  return (data as PaginaCursos | null) ?? PADRAO_PAGINA;
}

export async function produtosPublicados(): Promise<ProdutoCurso[]> {
  const { data } = await createAdminClient()
    .from("cursos_produtos")
    .select("*")
    .eq("publicado", true)
    .order("ordem")
    .order("created_at");
  return (data ?? []) as ProdutoCurso[];
}

/** Linhas de texto não vazias (campos de lista da página). */
export const linhas = (t: string | null | undefined) => (t ?? "").split("\n").map((l) => l.trim()).filter(Boolean);

/** FAQ: pergunta na primeira linha, resposta nas seguintes; blocos separados por linha em branco. */
export function lerFaq(t: string) {
  return t
    .split(/\n\s*\n/)
    .map((bloco) => {
      const [pergunta, ...resto] = bloco.trim().split("\n");
      return { pergunta: pergunta?.trim() ?? "", resposta: resto.join("\n").trim() };
    })
    .filter((q) => q.pergunta && q.resposta);
}

// ---------------------------------------------------------------------
// Alunos e acessos
// ---------------------------------------------------------------------

/** Encontra o aluno pelo e-mail ou cria. Não troca o nome de quem já existe. */
export async function alunoPorEmail(email: string, nome: string, whatsapp: string | null): Promise<{ aluno: AlunoCurso; novo: boolean } | null> {
  const admin = createAdminClient();
  const e = email.trim().toLowerCase();
  const { data: existente } = await admin.from("cursos_alunos").select("id, email, nome, whatsapp, token").eq("email", e).maybeSingle();
  if (existente) {
    if (whatsapp && !existente.whatsapp) await admin.from("cursos_alunos").update({ whatsapp }).eq("id", existente.id);
    return { aluno: existente as AlunoCurso, novo: false };
  }
  const { data, error } = await admin.from("cursos_alunos").insert({ email: e, nome, whatsapp }).select("id, email, nome, whatsapp, token").single();
  if (error) {
    // Corrida: outro pedido criou o mesmo e-mail ao mesmo tempo
    const { data: outra } = await admin.from("cursos_alunos").select("id, email, nome, whatsapp, token").eq("email", e).maybeSingle();
    return outra ? { aluno: outra as AlunoCurso, novo: false } : null;
  }
  return { aluno: data as AlunoCurso, novo: true };
}

/** Libera os e-books do pedido (um pacote libera cada e-book dele). */
async function liberarAcessos(pedidoId: string) {
  const admin = createAdminClient();
  const { data: pedido } = await admin.from("cursos_pedidos").select("aluno_id, produto_id").eq("id", pedidoId).single();
  if (!pedido?.produto_id) return;
  const { data: produto } = await admin.from("cursos_produtos").select("id, tipo, itens_pacote").eq("id", pedido.produto_id).single();
  if (!produto) return;
  const ids: string[] = produto.tipo === "pacote" ? (produto.itens_pacote as string[]) : [produto.id as string];
  if (ids.length === 0) return;
  await admin
    .from("cursos_acessos")
    .upsert(ids.map((produto_id) => ({ aluno_id: pedido.aluno_id, produto_id, pedido_id: pedidoId })), { onConflict: "aluno_id,produto_id", ignoreDuplicates: true });
}

/** Marca o pedido como pago (uma vez só), libera o acesso e manda o e-mail com o link da área do aluno. */
export async function confirmarPedido(pedidoId: string, extras: { metodo?: string | null; mp_pagamento_id?: string | null } = {}) {
  const admin = createAdminClient();
  const { data: atualizado } = await admin
    .from("cursos_pedidos")
    .update({ status: "pago", pago_em: new Date().toISOString(), ...extras })
    .eq("id", pedidoId)
    .neq("status", "pago")
    .select("id, titulo, aluno_id")
    .maybeSingle();
  await liberarAcessos(pedidoId);
  if (!atualizado) return false; // já estava pago: nada de e-mail repetido
  const { data: aluno } = await admin.from("cursos_alunos").select("email, nome, token").eq("id", atualizado.aluno_id).single();
  if (aluno) {
    await enviarEmail({
      para: [aluno.email as string],
      assunto: `Seu acesso: ${atualizado.titulo}`,
      html: modeloEmail(
        `Oi, ${(aluno.nome as string).split(" ")[0]}! Seu material está liberado`,
        `Obrigado por escolher a Umami. "${atualizado.titulo}" já está na sua área do aluno, pronto para baixar.\n\nGuarde este e-mail: o link abaixo é pessoal e sempre leva às suas compras.`,
        { rotulo: "Abrir minha área do aluno", url: urlCursos(`acesso/${aluno.token}`) },
      ),
    });
  }
  return true;
}

/** Reembolso ou estorno: o pedido deixa de valer e os e-books liberados por ele saem da área do aluno. */
export async function cancelarPedido(pedidoId: string, status: "recusado" | "reembolsado") {
  const admin = createAdminClient();
  const { data: pedido } = await admin.from("cursos_pedidos").select("status").eq("id", pedidoId).maybeSingle();
  if (!pedido) return;
  if (status === "recusado" && pedido.status === "pago") return; // recusa de uma 2ª tentativa não desfaz um pagamento aprovado
  await admin.from("cursos_pedidos").update({ status }).eq("id", pedidoId);
  if (status === "reembolsado") await admin.from("cursos_acessos").delete().eq("pedido_id", pedidoId);
}

// ---------------------------------------------------------------------
// Mercado Pago (Checkout Pro: Pix e cartão)
// ---------------------------------------------------------------------

// MP_API_URL só existe para testes locais; em produção fica a API oficial
const MP = process.env.MP_API_URL ?? "https://api.mercadopago.com";
export const mercadoPagoConfigurado = () => !!process.env.MP_ACCESS_TOKEN;

export async function criarCheckout(pedido: { id: string; titulo: string; valor: number }, aluno: { email: string; nome: string }) {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) return null;
  const voltar = urlCursos(`obrigado?pedido=${pedido.id}`);
  const r = await fetch(`${MP}/checkout/preferences`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "X-Idempotency-Key": pedido.id },
    body: JSON.stringify({
      items: [{ id: pedido.id, title: pedido.titulo, quantity: 1, unit_price: Number(pedido.valor), currency_id: "BRL" }],
      payer: { email: aluno.email, name: aluno.nome },
      external_reference: pedido.id,
      notification_url: `${urlDoSistema()}/api/cursos/mercadopago`,
      back_urls: { success: voltar, pending: voltar, failure: voltar },
      auto_return: "approved",
      statement_descriptor: "UMAMI CURSOS",
      // Só Pix e cartão: boleto demora dias para compensar
      payment_methods: { excluded_payment_types: [{ id: "ticket" }], installments: 12 },
    }),
  });
  if (!r.ok) {
    console.error("Mercado Pago: falha ao criar o checkout", r.status, await r.text());
    return null;
  }
  const dados = (await r.json()) as { id: string; init_point: string };
  await createAdminClient().from("cursos_pedidos").update({ mp_preferencia_id: dados.id }).eq("id", pedido.id);
  return dados.init_point;
}

const METODOS: Record<string, string> = { bank_transfer: "pix", credit_card: "cartao", debit_card: "cartao", account_money: "saldo_mp", ticket: "boleto" };

/**
 * Consulta o pagamento direto na API do Mercado Pago (nunca confia no que chega pela URL)
 * e atualiza o pedido. Usado pelo webhook e pela página de obrigado.
 */
export async function conferirPagamento(pagamentoId: string) {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token || !/^\d+$/.test(pagamentoId)) return null;
  const r = await fetch(`${MP}/v1/payments/${pagamentoId}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!r.ok) return null;
  const p = (await r.json()) as { id: number; status: string; external_reference: string | null; transaction_amount: number; payment_type_id: string };
  const pedidoId = p.external_reference ?? "";
  if (!UUID.test(pedidoId)) return null;
  const admin = createAdminClient();
  const { data: pedido } = await admin.from("cursos_pedidos").select("id, valor, status").eq("id", pedidoId).maybeSingle();
  if (!pedido) return null;

  if (p.status === "approved") {
    if (Number(p.transaction_amount) + 0.01 < Number(pedido.valor)) {
      console.error("Mercado Pago: valor pago menor que o do pedido", pedidoId, p.transaction_amount);
      return "pendente";
    }
    await confirmarPedido(pedidoId, { metodo: METODOS[p.payment_type_id] ?? p.payment_type_id, mp_pagamento_id: String(p.id) });
    return "pago";
  }
  if (p.status === "refunded" || p.status === "charged_back") {
    await cancelarPedido(pedidoId, "reembolsado");
    return "reembolsado";
  }
  if (p.status === "rejected" || p.status === "cancelled") {
    await cancelarPedido(pedidoId, "recusado");
    return "recusado";
  }
  return "pendente";
}

// ---------------------------------------------------------------------
// Download com marca d'água
// ---------------------------------------------------------------------

/** Gera (uma vez) a cópia do PDF com o nome e o e-mail do aluno em cada página. */
async function copiaComMarca(produto: { id: string; arquivo_path: string }, aluno: { id: string; nome: string; email: string }) {
  const admin = createAdminClient();
  const { data: acesso } = await admin.from("cursos_acessos").select("copia_path").eq("aluno_id", aluno.id).eq("produto_id", produto.id).single();
  if (acesso?.copia_path) return acesso.copia_path as string;

  const { data: arquivo, error } = await admin.storage.from("cursos-arquivos").download(produto.arquivo_path);
  if (error || !arquivo) return produto.arquivo_path;
  try {
    const pdf = await PDFDocument.load(await arquivo.arrayBuffer(), { ignoreEncryption: true });
    const fonte = await pdf.embedFont(StandardFonts.Helvetica);
    // Helvetica padrão só tem Latin-1: troca o que não couber
    const texto = `Licenciado para ${aluno.nome} · ${aluno.email} · Umami Estúdio Criativo`.replace(/[^\x20-\xff]/g, "?");
    for (const pagina of pdf.getPages()) {
      const { width, height } = pagina.getSize();
      const tamanho = Math.max(6, Math.min(9, width / 70));
      pagina.drawText(texto, { x: 24, y: 14, size: tamanho, font: fonte, color: rgb(0.45, 0.43, 0.4), opacity: 0.8 });
      pagina.drawText(`${aluno.nome} · ${aluno.email}`.replace(/[^\x20-\xff]/g, "?"), {
        x: width * 0.18,
        y: height * 0.3,
        size: Math.min(28, width / 22),
        font: fonte,
        color: rgb(0.6, 0.58, 0.55),
        opacity: 0.08,
        rotate: degrees(35),
      });
    }
    const bytes = await pdf.save();
    const caminho = `copias/${aluno.id}/${produto.id}-${Date.now()}.pdf`;
    const { error: erroEnvio } = await admin.storage.from("cursos-arquivos").upload(caminho, bytes, { contentType: "application/pdf" });
    if (erroEnvio) return produto.arquivo_path;
    await admin.from("cursos_acessos").update({ copia_path: caminho }).eq("aluno_id", aluno.id).eq("produto_id", produto.id);
    return caminho;
  } catch (e) {
    console.error("Marca d'água: não foi possível processar o PDF, entregando o original", e);
    return produto.arquivo_path;
  }
}

type Download = { url?: string; erro?: string };

/** Link temporário (2 minutos) para baixar o e-book, pela área do aluno (token pessoal). */
export async function linkDeDownload(token: string, produtoId: string): Promise<Download> {
  if (!TOKEN.test(token) || !UUID.test(produtoId)) return { erro: "Link inválido." };
  const { data: aluno } = await createAdminClient().from("cursos_alunos").select("id, nome, email").eq("token", token).maybeSingle();
  if (!aluno) return { erro: "Link inválido." };
  return baixar(aluno as { id: string; nome: string; email: string }, produtoId);
}

/** Download do e-book grátis logo depois do cadastro, pela página de obrigado (vale por 24 horas). */
export async function linkDeDownloadGratis(pedidoId: string): Promise<Download> {
  if (!UUID.test(pedidoId)) return { erro: "Link inválido." };
  const admin = createAdminClient();
  const { data: pedido } = await admin.from("cursos_pedidos").select("aluno_id, produto_id, status, metodo, created_at").eq("id", pedidoId).maybeSingle();
  const umDia = Date.now() - 24 * 60 * 60 * 1000;
  if (!pedido?.produto_id || pedido.status !== "pago" || pedido.metodo !== "gratis" || new Date(pedido.created_at as string).getTime() < umDia) {
    return { erro: "Este link expirou. Use o link da área do aluno que enviamos para o seu e-mail." };
  }
  const { data: aluno } = await admin.from("cursos_alunos").select("id, nome, email").eq("id", pedido.aluno_id).single();
  if (!aluno) return { erro: "Link inválido." };
  return baixar(aluno as { id: string; nome: string; email: string }, pedido.produto_id as string);
}

async function baixar(aluno: { id: string; nome: string; email: string }, produtoId: string): Promise<Download> {
  const admin = createAdminClient();
  const { data: acesso } = await admin.from("cursos_acessos").select("produto_id").eq("aluno_id", aluno.id).eq("produto_id", produtoId).maybeSingle();
  if (!acesso) return { erro: "Este material não está liberado para você." };
  const { data: produto } = await admin.from("cursos_produtos").select("id, slug, titulo, arquivo_path, arquivo_nome, marca_dagua").eq("id", produtoId).single();
  if (!produto?.arquivo_path) return { erro: "O arquivo deste material ainda não está disponível. Fale com a gente pelo WhatsApp." };

  const umDia = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await admin.from("cursos_downloads").select("id", { count: "exact", head: true }).eq("aluno_id", aluno.id).gte("created_at", umDia);
  if ((count ?? 0) >= LIMITE_DOWNLOADS_DIA) return { erro: "Você atingiu o limite de downloads de hoje. Tente de novo amanhã." };
  await admin.from("cursos_downloads").insert({ aluno_id: aluno.id, produto_id: produtoId });

  const caminho = produto.marca_dagua
    ? await copiaComMarca({ id: produto.id as string, arquivo_path: produto.arquivo_path as string }, aluno)
    : (produto.arquivo_path as string);
  const nome = `${produto.slug}.pdf`;
  const { data } = await admin.storage.from("cursos-arquivos").createSignedUrl(caminho, 120, { download: nome });
  if (!data?.signedUrl) return { erro: "Não foi possível gerar o download agora. Tente de novo." };
  return { url: data.signedUrl };
}

/** Manda de novo o link da área do aluno (no máximo um e-mail a cada 10 minutos). */
export async function reenviarAcesso(email: string, forcar = false) {
  const admin = createAdminClient();
  const { data: aluno } = await admin.from("cursos_alunos").select("id, nome, email, token, link_enviado_em").eq("email", email.trim().toLowerCase()).maybeSingle();
  if (!aluno) return false;
  const recente = aluno.link_enviado_em && Date.now() - new Date(aluno.link_enviado_em as string).getTime() < 10 * 60 * 1000;
  if (recente && !forcar) return true;
  await admin.from("cursos_alunos").update({ link_enviado_em: new Date().toISOString() }).eq("id", aluno.id);
  return enviarEmail({
    para: [aluno.email as string],
    assunto: "Seu link da área do aluno Umami",
    html: modeloEmail(
      `Oi, ${(aluno.nome as string).split(" ")[0]}!`,
      "Aqui está o link da sua área do aluno, com todos os materiais que você tem na Umami.",
      { rotulo: "Abrir minha área do aluno", url: urlCursos(`acesso/${aluno.token}`) },
    ),
  });
}
