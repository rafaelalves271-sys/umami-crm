"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { linkExpirado } from "@/lib/privacidade";
import { emailsDaEquipe, enviarEmail, modeloEmail, urlDoSistema } from "@/lib/email";

type Estado = { erro?: string; ok?: string } | undefined;

const TITULO = "Quero conhecer o plano mensal";

/** Convite do plano mensal aberto pelo link público da entrega (sem login). Validado pelo token secreto. */
export async function pedirPlanoMensalPeloLink(_: Estado, f: FormData): Promise<Estado> {
  const token = String(f.get("token") ?? "");
  if (!/^[a-f0-9]{64}$/.test(token)) return { erro: "Link inválido." };
  const admin = createAdminClient();
  const { data: entrega } = await admin.from("entregas").select("*").eq("token", token).maybeSingle();
  if (!entrega) return { erro: "Link inválido." };
  if (linkExpirado(entrega.link_expira_em as string | null)) return { erro: "Este link expirou. Fale com a equipe da Umami." };
  const clienteId = entrega.cliente_id as string;
  const { data: aberto } = await admin
    .from("solicitacoes")
    .select("id")
    .eq("cliente_id", clienteId)
    .eq("titulo", TITULO)
    .neq("status", "concluida")
    .limit(1)
    .maybeSingle();
  if (aberto) return { ok: "Já recebemos seu interesse. A equipe da Umami vai falar com você em breve!" };
  const recado = String(f.get("recado") ?? "").trim().slice(0, 2000);
  const { error } = await admin.from("solicitacoes").insert({
    cliente_id: clienteId,
    titulo: TITULO,
    descricao: recado || "Cliente de sessão avulsa pediu para conhecer o plano mensal pelo link das fotos.",
    status: "aberta",
    aberta_por: null,
  });
  if (error) return { erro: "Não foi possível enviar. Tente de novo." };
  const { nomeCliente, emails } = await emailsDaEquipe(clienteId);
  await enviarEmail({
    para: emails,
    assunto: `🎯 ${nomeCliente} quer conhecer o plano mensal`,
    html: modeloEmail(`${nomeCliente} quer conhecer o plano mensal`, recado || "O cliente clicou no convite da página das fotos.", {
      rotulo: "Abrir a ficha",
      url: `${urlDoSistema()}/clientes/${clienteId}?aba=solicitacoes`,
    }),
  });
  revalidatePath(`/e/${token}`);
  return { ok: "Recebemos seu interesse! A equipe da Umami vai falar com você em breve." };
}
