"use server";

import { revalidatePath } from "next/cache";
import { exigirCliente } from "@/lib/portal";
import { createClient } from "@/lib/supabase/server";
import { emailsDaEquipe, enviarEmail, modeloEmail, urlDoSistema } from "@/lib/email";
import { BRIEFINGS, lerRespostas, type TipoBriefing } from "@/lib/briefings";

type Estado = { erro?: string; ok?: string } | undefined;

export async function decidirArte(_: Estado, f: FormData): Promise<Estado> {
  await exigirCliente();
  const versaoId = String(f.get("versao_id") ?? "");
  const decisao = String(f.get("decisao") ?? "");
  const comentario = String(f.get("comentario") ?? "").trim();
  if (decisao !== "aprovada" && decisao !== "ajuste") return { erro: "Escolha aprovar ou pedir ajuste." };
  if (decisao === "ajuste" && !comentario) return { erro: "Conte o que precisa mudar." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("decidir_arte", { p_versao_id: versaoId, p_decisao: decisao, p_comentario: comentario || null });
  if (error) return { erro: "Não foi possível registrar. Atualize a página e tente de novo." };

  // Avisa a equipe (responsável pelo cliente + administradores)
  const { data: versao } = await supabase.from("versoes_arte").select("post_id, numero, post:posts!versoes_arte_post_id_fkey(titulo, cliente_id)").eq("id", versaoId).single();
  const post = versao?.post as unknown as { titulo: string; cliente_id: string } | null;
  if (post) {
    const { nomeCliente, emails } = await emailsDaEquipe(post.cliente_id);
    await enviarEmail({
      para: emails,
      assunto: decisao === "aprovada" ? `${nomeCliente} aprovou "${post.titulo}"` : `${nomeCliente} pediu ajuste em "${post.titulo}"`,
      html: modeloEmail(
        decisao === "aprovada" ? "Arte aprovada" : "Pedido de ajuste",
        decisao === "aprovada" ? `${nomeCliente} aprovou a versão ${versao?.numero} de "${post.titulo}".` : `${nomeCliente} pediu ajuste na versão ${versao?.numero} de "${post.titulo}": ${comentario}`,
        { rotulo: "Abrir o post", url: `${urlDoSistema()}/clientes/${post.cliente_id}/posts/${versao?.post_id}` },
      ),
    });
  }
  revalidatePath("/portal", "layout");
  return { ok: decisao === "aprovada" ? "Arte aprovada. Obrigado!" : "Pedido de ajuste enviado para a equipe." };
}

export async function abrirSolicitacao(_: Estado, f: FormData): Promise<Estado> {
  const usuario = await exigirCliente();
  const titulo = String(f.get("titulo") ?? "").trim();
  if (!titulo) return { erro: "Diga o que você precisa." };
  const supabase = await createClient();
  const { error } = await supabase.from("solicitacoes").insert({
    cliente_id: usuario.cliente_id,
    titulo,
    descricao: String(f.get("descricao") ?? "").trim() || null,
    status: "aberta",
  });
  if (error) return { erro: "Não foi possível enviar." };
  const { nomeCliente, emails } = await emailsDaEquipe(usuario.cliente_id);
  await enviarEmail({
    para: emails,
    assunto: `Novo pedido de ${nomeCliente}: ${titulo}`,
    html: modeloEmail(`Novo pedido de ${nomeCliente}`, titulo, { rotulo: "Ver pedido", url: `${urlDoSistema()}/clientes/${usuario.cliente_id}?aba=solicitacoes` }),
  });
  revalidatePath("/portal", "layout");
  return { ok: "Pedido enviado. A equipe da Umami vai responder em breve." };
}

export async function enviarBriefing(_: Estado, f: FormData): Promise<Estado> {
  const usuario = await exigirCliente();
  const def = BRIEFINGS[String(f.get("tipo_briefing") ?? "") as TipoBriefing];
  if (!def) return { erro: "Briefing inválido." };
  const { respostas, faltando } = lerRespostas(def, f);
  if (faltando.length) return { erro: `Falta responder: ${faltando.join(", ")}.` };
  const supabase = await createClient();
  const { error } = await supabase.from("briefings").insert({ cliente_id: usuario.cliente_id, tipo: def.tipo, respostas, enviado_por: usuario.id });
  if (error) return { erro: "Não foi possível enviar. Tente de novo em instantes." };
  const { nomeCliente, emails } = await emailsDaEquipe(usuario.cliente_id);
  await enviarEmail({
    para: emails,
    assunto: `${nomeCliente} enviou o ${def.nome.toLowerCase()}`,
    html: modeloEmail(`${def.nome} de ${nomeCliente}`, `${nomeCliente} preencheu o ${def.nome.toLowerCase()}.`, {
      rotulo: "Ver respostas",
      url: `${urlDoSistema()}/clientes/${usuario.cliente_id}?aba=briefings`,
    }),
  });
  revalidatePath("/portal", "layout");
  return { ok: "Briefing enviado. Obrigado! A equipe da Umami já recebeu suas respostas." };
}

const TITULO_PLANO_MENSAL = "Quero conhecer o plano mensal";

/** Cliente avulso pede para conhecer o plano mensal (vira um pedido para a equipe). */
export async function pedirPlanoMensal(_: Estado, f: FormData): Promise<Estado> {
  const usuario = await exigirCliente();
  const supabase = await createClient();
  const { data: aberto } = await supabase
    .from("solicitacoes")
    .select("id")
    .eq("titulo", TITULO_PLANO_MENSAL)
    .neq("status", "concluida")
    .limit(1)
    .maybeSingle();
  if (aberto) return { ok: "Já recebemos seu interesse. A equipe da Umami vai falar com você em breve!" };
  const recado = String(f.get("recado") ?? "").trim().slice(0, 2000);
  const { error } = await supabase.from("solicitacoes").insert({
    cliente_id: usuario.cliente_id,
    titulo: TITULO_PLANO_MENSAL,
    descricao: recado || "Cliente de sessão avulsa pediu para conhecer o plano mensal pela área do cliente.",
    status: "aberta",
  });
  if (error) return { erro: "Não foi possível enviar. Tente de novo." };
  const { nomeCliente, emails } = await emailsDaEquipe(usuario.cliente_id);
  await enviarEmail({
    para: emails,
    assunto: `🎯 ${nomeCliente} quer conhecer o plano mensal`,
    html: modeloEmail(`${nomeCliente} quer conhecer o plano mensal`, recado || "O cliente de sessão avulsa clicou no convite da área do cliente.", {
      rotulo: "Abrir a ficha",
      url: `${urlDoSistema()}/clientes/${usuario.cliente_id}?aba=solicitacoes`,
    }),
  });
  revalidatePath("/portal", "layout");
  return { ok: "Recebemos seu interesse! A equipe da Umami vai falar com você em breve." };
}

const PEDIDOS_PRIVACIDADE: Record<string, string> = {
  correcao: "Corrigir dados",
  exclusao: "Excluir meus dados",
  informacao: "Saber como meus dados são usados ou com quem são compartilhados",
  revogacao: "Revogar consentimento",
  outro: "Outro pedido sobre privacidade",
};

/** Pedido do titular (LGPD, art. 18) pela área do cliente. Vira uma solicitação e avisa os administradores. */
export async function pedirPrivacidade(_: Estado, f: FormData): Promise<Estado> {
  const usuario = await exigirCliente();
  const tipo = String(f.get("tipo") ?? "");
  const detalhe = String(f.get("detalhe") ?? "").trim().slice(0, 2000);
  if (!PEDIDOS_PRIVACIDADE[tipo]) return { erro: "Escolha o tipo de pedido." };
  if (tipo === "correcao" && !detalhe) return { erro: "Conte qual dado está errado e qual é o certo." };
  const titulo = `Privacidade (LGPD): ${PEDIDOS_PRIVACIDADE[tipo]}`;
  const supabase = await createClient();
  const { error } = await supabase.from("solicitacoes").insert({
    cliente_id: usuario.cliente_id,
    titulo,
    descricao: `${detalhe ? `${detalhe}\n\n` : ""}Pedido feito por ${usuario.nome || usuario.email} (${usuario.email}). Prazo de resposta recomendado: 15 dias.`,
    status: "aberta",
  });
  if (error) return { erro: "Não foi possível enviar." };
  const { createAdminClient } = await import("@/lib/supabase/server");
  const { data: admins } = await createAdminClient().from("profiles").select("email").eq("perfil", "admin");
  const { nomeCliente } = await emailsDaEquipe(usuario.cliente_id);
  await enviarEmail({
    para: (admins ?? []).map((a) => a.email as string).filter(Boolean),
    assunto: `Pedido de privacidade de ${nomeCliente}`,
    html: modeloEmail(titulo, `${nomeCliente} (${usuario.email}) fez um pedido de privacidade pela área do cliente. Responda em até 15 dias.`, {
      rotulo: "Ver pedido",
      url: `${urlDoSistema()}/clientes/${usuario.cliente_id}?aba=solicitacoes`,
    }),
  });
  revalidatePath("/portal", "layout");
  return { ok: "Pedido enviado. Respondemos em até 15 dias pelo seu e-mail." };
}
