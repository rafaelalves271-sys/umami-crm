import { type NextRequest } from "next/server";
import { linkDeDownloadGratis } from "@/lib/cursos";

export const dynamic = "force-dynamic";

/** Download do e-book grátis direto da página de obrigado. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/cursos/baixar/[pedido]">) {
  const { pedido } = await ctx.params;
  const r = await linkDeDownloadGratis(pedido);
  if (r.url) return Response.redirect(r.url, 303);
  return new Response(r.erro ?? "Link inválido.", { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
