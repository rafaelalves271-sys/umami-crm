import { createHmac, timingSafeEqual } from "node:crypto";
import { type NextRequest } from "next/server";
import { conferirPagamento } from "@/lib/cursos";

export const dynamic = "force-dynamic";

/**
 * Confere a assinatura x-signature do Mercado Pago (quando MP_WEBHOOK_SECRET está configurada).
 * Aviso sem assinatura é aceito porque o pagamento é sempre consultado de novo na API
 * com o nosso token: um aviso falso não consegue liberar nada.
 */
function assinaturaValida(request: NextRequest, dataId: string) {
  const segredo = process.env.MP_WEBHOOK_SECRET;
  if (!segredo || !request.headers.get("x-signature")) return true;
  const partes = Object.fromEntries(
    (request.headers.get("x-signature") ?? "").split(",").map((p) => p.split("=").map((s) => s.trim()) as [string, string]),
  );
  if (!partes.ts || !partes.v1) return false;
  const requestId = request.headers.get("x-request-id");
  const manifesto = `${dataId ? `id:${dataId.toLowerCase()};` : ""}${requestId ? `request-id:${requestId};` : ""}ts:${partes.ts};`;
  const esperado = createHmac("sha256", segredo).update(manifesto).digest("hex");
  return esperado.length === partes.v1.length && timingSafeEqual(Buffer.from(esperado), Buffer.from(partes.v1));
}

/**
 * Aviso do Mercado Pago de que um pagamento mudou. O conteúdo do aviso não é usado
 * como verdade: o pagamento é sempre consultado de novo na API antes de liberar o acesso.
 */
export async function POST(request: NextRequest) {
  const busca = request.nextUrl.searchParams;
  let corpo: { type?: string; data?: { id?: string | number } } = {};
  try {
    corpo = await request.json();
  } catch {}
  const tipo = busca.get("type") ?? busca.get("topic") ?? corpo.type ?? "";
  const id = String(busca.get("data.id") ?? busca.get("id") ?? corpo.data?.id ?? "");

  if (!assinaturaValida(request, busca.get("data.id") ?? "")) return Response.json({ erro: "Assinatura inválida" }, { status: 401 });
  if (tipo !== "payment" || !id) return Response.json({ ok: true, ignorado: true });

  const resultado = await conferirPagamento(id);
  return Response.json({ ok: true, resultado });
}
