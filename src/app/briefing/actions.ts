"use server";

import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/server";
import { BRIEFINGS, lerRespostas } from "@/lib/briefings";
import { enviarEmail, modeloEmail, urlDoSistema } from "@/lib/email";
import { codigoDoIp, segundosDesde } from "./protecao";
import { VERSAO_POLITICA } from "@/lib/privacidade";

type Estado = { erro?: string; ok?: string } | undefined;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIMITE_POR_HORA_IP = 3;
const LIMITE_POR_HORA_TOTAL = 30;

const texto = (f: FormData, nome: string, max = 200) => String(f.get(nome) ?? "").trim().slice(0, max);

/** Briefing de foto e vídeo enviado pelo link público, sem login. */
export async function enviarBriefingPublico(_: Estado, f: FormData): Promise<Estado> {
  // Proteção contra robôs: campo escondido preenchido ou envio rápido demais
  if (texto(f, "empresa_site")) return { ok: "Recebido." };
  const segundos = segundosDesde(texto(f, "inicio"));
  if (segundos === null || segundos > 60 * 60 * 24) return { erro: "A página ficou aberta por muito tempo. Atualize e envie de novo." };
  if (segundos < 8) return { erro: "Opa, foi rápido demais. Confira as respostas e envie de novo." };

  const restaurante = texto(f, "restaurante");
  const contato = texto(f, "contato_nome");
  const whatsapp = texto(f, "whatsapp", 40);
  const email = texto(f, "email");
  if (!restaurante || !contato || whatsapp.replace(/\D/g, "").length < 10) return { erro: "Preencha o nome do restaurante, o seu nome e um WhatsApp com DDD." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erro: "Confira o e-mail." };

  const def = BRIEFINGS.foto_video;
  const { respostas, faltando } = lerRespostas(def, f);
  if (faltando.length) return { erro: `Falta responder: ${faltando.join(", ")}.` };

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "desconhecido";
  const ipHash = codigoDoIp(ip);
  const admin = createAdminClient();
  const umaHora = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const [{ count: doIp }, { count: total }] = await Promise.all([
    admin.from("briefings").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", umaHora),
    admin.from("briefings").select("id", { count: "exact", head: true }).is("enviado_por", null).not("ip_hash", "is", null).gte("created_at", umaHora),
  ]);
  if ((doIp ?? 0) >= LIMITE_POR_HORA_IP || (total ?? 0) >= LIMITE_POR_HORA_TOTAL) {
    return { erro: "Recebemos muitos envios agora. Tente de novo daqui a pouco ou fale com a gente pelo WhatsApp." };
  }

  const extras = {
    instagram: texto(f, "instagram"),
    cidade: texto(f, "cidade"),
  };

  // Link enviado pela equipe para um lead que já está no funil
  let leadId: string | null = null;
  let responsavelId: string | null = null;
  const leadParam = texto(f, "lead", 40);
  if (UUID.test(leadParam)) {
    const { data: lead } = await admin.from("leads").select("id, responsavel_id, etapa").eq("id", leadParam).maybeSingle();
    if (lead && lead.etapa !== "perdido") {
      leadId = lead.id as string;
      responsavelId = (lead.responsavel_id as string | null) ?? null;
      await admin.from("leads").update({ avulso: true }).eq("id", leadId);
    }
  }
  if (!leadId) {
    const { data: novo, error } = await admin
      .from("leads")
      .insert({
        restaurante,
        contato_nome: contato,
        whatsapp,
        email: email || null,
        cidade: extras.cidade || null,
        origem: "site",
        etapa: "lead_novo",
        avulso: true,
        proximo_passo: "Briefing de sessão avulsa recebido: combinar data e valor",
      })
      .select("id")
      .single();
    if (error || !novo) return { erro: "Não foi possível enviar. Tente de novo em instantes." };
    leadId = novo.id as string;
  }

  // Registro do aviso de privacidade e do consentimento de marketing (opcional, nunca vem marcado).
  // Em separado: se o SQL lgpd.sql ainda não rodou, o briefing é salvo do mesmo jeito.
  const agora = new Date().toISOString();
  const aceitouMarketing = f.get("consentimento_marketing") === "sim";
  const { error: erroConsentimento } = await admin
    .from("leads")
    .update({
      aviso_privacidade_em: agora,
      aviso_privacidade_versao: VERSAO_POLITICA,
      ...(aceitouMarketing ? { consentimento_marketing: true, consentimento_marketing_em: agora } : {}),
    })
    .eq("id", leadId);
  if (erroConsentimento) console.error("Consentimento não registrado (falta rodar lgpd.sql?):", erroConsentimento.message);

  const { error } = await admin.from("briefings").insert({
    lead_id: leadId,
    tipo: "foto_video",
    respostas: {
      ...respostas,
      _contato: `${contato} · ${whatsapp}${email ? ` · ${email}` : ""}`,
      _restaurante: restaurante,
      ...(extras.instagram ? { _instagram: extras.instagram } : {}),
      ...(extras.cidade ? { _cidade: extras.cidade } : {}),
    },
    enviado_por: null,
    ip_hash: ipHash,
  });
  if (error) return { erro: "Não foi possível enviar. Tente de novo em instantes." };

  const { data: pessoas } = await admin.from("profiles").select("id, email, perfil").in("perfil", ["admin", "equipe"]);
  const emails = [...new Set((pessoas ?? []).filter((p) => p.perfil === "admin" || p.id === responsavelId).map((p) => p.email as string).filter(Boolean))];
  await enviarEmail({
    para: emails,
    assunto: `Novo briefing de sessão avulsa: ${restaurante}`,
    html: modeloEmail(`Briefing de ${restaurante}`, `${contato} (${whatsapp}) preencheu o briefing de foto e vídeo pelo link público.`, {
      rotulo: "Abrir no funil",
      url: `${urlDoSistema()}/funil?lead=${leadId}`,
    }),
  });
  return { ok: "Briefing enviado! A equipe da Umami vai falar com você pelo WhatsApp para combinar a sessão." };
}
