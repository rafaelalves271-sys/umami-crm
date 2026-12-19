import { type NextRequest } from "next/server";
import { linkDeDownload } from "@/lib/cursos";

export const dynamic = "force-dynamic";

/** Gera um link de 2 minutos para o PDF (com marca d'água) e redireciona. O PDF nunca fica público. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/cursos/acesso/[token]/baixar/[produto]">) {
  const { token, produto } = await ctx.params;
  const r = await linkDeDownload(token, produto);
  if (r.url) return Response.redirect(r.url, 303);
  return new Response(r.erro ?? "Link inválido.", { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
