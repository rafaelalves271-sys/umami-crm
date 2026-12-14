"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { enviarEmail, modeloEmail, urlDoSistema } from "@/lib/email";
import { propostaExpirada } from "@/lib/privacidade";

type Estado = { erro?: string; ok?: string } | undefined;

/** Resposta pública do cliente: aceitar ou recusar. Validada pelo token secreto do link. */
export async function responderProposta(_: Estado, f: FormData): Promise<Estado> {
  const token = String(f.get("token") ?? "");
  const resposta = String(f.get("resposta") ?? "");
  const comentario = String(f.get("comentario") ?? "").trim().slice(0, 2000);
  if (!/^[a-f0-9]{64}$/.test(token) || (resposta !== "aceita" && resposta !== "recusada")) return { erro: "Link inválido." };
  const admin = createAdminClient();
  const { data: p } = await admin.from("propostas").select("id, lead_id, restaurante, status, validade").eq("token", token).maybeSingle();
  if (!p || propostaExpirada(p.validade as string)) return { erro: "Proposta não encontrada ou expirada." };
  if (p.status === "aceita" || p.status === "recusada") return { erro: "Esta proposta já foi respondida." };

  await admin.from("propostas").update({ status: resposta, respondida_em: new Date().toISOString() }).eq("id", p.id);
  const texto = resposta === "aceita" ? `${p.restaurante} aceitou a proposta.` : `${p.restaurante} recusou a proposta.`;
  if (p.lead_id) {
    await admin.from("atividades").insert({ lead_id: p.lead_id, tipo: "nota", descricao: comentario ? `${texto} Comentário: ${comentario}` : texto, concluida_em: new Date().toISOString(), autor_id: null });
    if (resposta === "aceita") await admin.from("leads").update({ etapa: "negociacao" }).eq("id", p.lead_id).in("etapa", ["lead_novo", "primeiro_contato", "reuniao_marcada", "proposta_enviada"]);
  }
  const { data: admins } = await admin.from("profiles").select("email").eq("perfil", "admin");
  await enviarEmail({
    para: (admins ?? []).map((a) => a.email as string).filter(Boolean),
    assunto: resposta === "aceita" ? `🎉 ${p.restaurante} aceitou a proposta` : `${p.restaurante} recusou a proposta`,
    html: modeloEmail(resposta === "aceita" ? "Proposta aceita" : "Proposta recusada", comentario ? `${texto} Comentário: ${comentario}` : texto, { rotulo: "Abrir a proposta", url: `${urlDoSistema()}/propostas/${p.id}` }),
  });
  revalidatePath(`/p/${token}`);
  revalidatePath("/propostas");
  return { ok: resposta === "aceita" ? "Proposta aceita! Nossa equipe vai entrar em contato para os próximos passos." : "Resposta registrada. Obrigado pelo retorno!" };
}
