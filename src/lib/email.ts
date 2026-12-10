import "server-only";

/**
 * Envia e-mail pelo Resend (https://resend.com) se RESEND_API_KEY estiver configurada.
 * Sem a chave, não envia nada e o sistema segue funcionando normalmente.
 */
export async function enviarEmail({ para, assunto, html }: { para: string[]; assunto: string; html: string }): Promise<boolean> {
  const chave = process.env.RESEND_API_KEY;
  const remetente = process.env.EMAIL_REMETENTE ?? "Umami Estúdio Criativo <avisos@umamiestudiocriativo.com.br>";
  if (!chave || para.length === 0) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: remetente, to: para, subject: assunto, html }),
    });
    if (!r.ok) console.error("Falha ao enviar e-mail:", r.status, await r.text());
    return r.ok;
  } catch (e) {
    console.error("Falha ao enviar e-mail:", e);
    return false;
  }
}

export function urlDoSistema() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://app.umamiestudiocriativo.com.br").replace(/\/$/, "");
}

export function modeloEmail(titulo: string, texto: string, botao?: { rotulo: string; url: string }) {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  return `<div style="background:#f3ede2;padding:32px;font-family:Arial,sans-serif;color:#1e1d1b">
  <div style="max-width:480px;margin:auto;background:#fff;border-radius:16px;padding:28px">
    <p style="font-size:22px;font-weight:800;margin:0 0 4px">umami<span style="color:#a5231b">.</span></p>
    <h1 style="font-size:18px;margin:16px 0 8px">${esc(titulo)}</h1>
    <p style="font-size:15px;line-height:1.5;margin:0 0 20px;white-space:pre-line">${esc(texto)}</p>
    ${botao ? `<a href="${esc(botao.url)}" style="display:inline-block;background:#a5231b;color:#f3ede2;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px">${esc(botao.rotulo)}</a>` : ""}
  </div></div>`;
}

/** E-mails da equipe que deve saber de algo deste cliente: o responsável e os administradores. */
export async function emailsDaEquipe(clienteId: string) {
  const { createAdminClient } = await import("./supabase/server");
  const admin = createAdminClient();
  const { data: cliente } = await admin.from("clientes").select("nome, responsavel_id").eq("id", clienteId).single();
  const { data: pessoas } = await admin.from("profiles").select("id, email, perfil").in("perfil", ["admin", "equipe"]);
  const emails = (pessoas ?? [])
    .filter((p) => p.perfil === "admin" || p.id === cliente?.responsavel_id)
    .map((p) => p.email as string)
    .filter(Boolean);
  return { nomeCliente: (cliente?.nome as string) ?? "Cliente", emails: [...new Set(emails)] };
}
