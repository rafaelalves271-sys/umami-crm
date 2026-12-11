"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { codigoDoIp, segundosDesde } from "@/app/briefing/protecao";
import {
  EMAIL,
  UUID,
  alunoPorEmail,
  confirmarPedido,
  criarCheckout,
  gratuito,
  mercadoPagoConfigurado,
  reenviarAcesso,
  type ProdutoCurso,
} from "@/lib/cursos";

type Estado = { erro?: string; ok?: string } | undefined;

const LIMITE_PEDIDOS_HORA_IP = 8;
const texto = (f: FormData, nome: string, max = 120) => String(f.get(nome) ?? "").trim().slice(0, max);

/** Barra robôs: campo escondido, formulário enviado rápido demais e excesso de pedidos por IP. */
async function protecao(f: FormData): Promise<{ erro?: string; robo?: boolean; ipHash?: string }> {
  if (texto(f, "site_empresa")) return { robo: true };
  const segundos = segundosDesde(texto(f, "inicio", 200));
  if (segundos === null || segundos > 60 * 60 * 24) return { erro: "A página ficou aberta por muito tempo. Atualize e tente de novo." };
  if (segundos < 3) return { erro: "Opa, foi rápido demais. Confira os dados e tente de novo." };
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "desconhecido";
  const ipHash = codigoDoIp(ip);
  const umaHora = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await createAdminClient().from("cursos_pedidos").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", umaHora);
  if ((count ?? 0) >= LIMITE_PEDIDOS_HORA_IP) return { erro: "Muitas tentativas agora. Espere alguns minutos ou fale com a gente pelo WhatsApp." };
  return { ipHash };
}

/** Compra (vai para o Mercado Pago) ou e-book grátis (libera na hora). */
export async function pedirProduto(_: Estado, f: FormData): Promise<Estado> {
  const p = await protecao(f);
  if (p.robo) return { ok: "Recebido." };
  if (p.erro) return { erro: p.erro };

  const produtoId = texto(f, "produto", 40);
  const nome = texto(f, "nome");
  const email = texto(f, "email").toLowerCase();
  const whatsapp = texto(f, "whatsapp", 40) || null;
  if (!UUID.test(produtoId)) return { erro: "Produto inválido." };
  if (nome.length < 2) return { erro: "Informe seu nome." };
  if (!EMAIL.test(email)) return { erro: "Confira o e-mail: é para ele que enviamos o acesso." };
  if (f.get("aceite") !== "on") return { erro: "Para continuar, aceite os termos de uso e a política de reembolso." };

  const admin = createAdminClient();
  const { data } = await admin.from("cursos_produtos").select("*").eq("id", produtoId).eq("publicado", true).maybeSingle();
  const produto = data as ProdutoCurso | null;
  if (!produto || produto.tipo === "hotmart") return { erro: "Este produto não está disponível." };
  const livre = gratuito(produto);
  if (!livre && !mercadoPagoConfigurado()) return { erro: "As vendas abrem em breve. Fale com a gente pelo WhatsApp para garantir o seu." };

  const r = await alunoPorEmail(email, nome, whatsapp);
  if (!r) return { erro: "Não foi possível continuar agora. Tente de novo em instantes." };

  const { data: pedido, error } = await admin
    .from("cursos_pedidos")
    .insert({ aluno_id: r.aluno.id, produto_id: produto.id, titulo: produto.titulo, valor: produto.preco, status: "pendente", metodo: livre ? "gratis" : null, ip_hash: p.ipHash })
    .select("id, titulo, valor")
    .single();
  if (error || !pedido) return { erro: "Não foi possível continuar agora. Tente de novo em instantes." };

  if (livre) {
    await confirmarPedido(pedido.id as string);
    // A página de obrigado libera só este e-book. A área do aluno completa vai por e-mail,
    // para que ninguém abra as compras de outra pessoa digitando o e-mail dela.
    redirect(`/cursos/obrigado?pedido=${pedido.id}`);
  }

  const checkout = await criarCheckout({ id: pedido.id as string, titulo: pedido.titulo as string, valor: Number(pedido.valor) }, { email, nome });
  if (!checkout) return { erro: "Não conseguimos abrir o pagamento agora. Tente de novo em instantes." };
  redirect(checkout);
}

/** "Esqueci meu link": manda o acesso para o e-mail, se houver cadastro. A resposta é sempre a mesma. */
export async function recuperarAcesso(_: Estado, f: FormData): Promise<Estado> {
  if (texto(f, "site_empresa")) return { ok: "Recebido." };
  const email = texto(f, "email").toLowerCase();
  if (!EMAIL.test(email)) return { erro: "Confira o e-mail." };
  await reenviarAcesso(email);
  return { ok: "Se este e-mail tiver compras na Umami, o link da área do aluno chega em instantes. Confira também o spam." };
}
