import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// /api/cron se protege sozinha com o CRON_SECRET
const ROTAS_PUBLICAS = ["/login", "/recuperar-senha", "/auth", "/p", "/briefing", "/api/cron", "/e", "/r", "/privacidade", "/cursos", "/api/cursos"];

// Vitrine de cursos num subdomínio próprio (ex.: cursos.umamiestudiocriativo.com.br):
// a raiz dele mostra /cursos e as telas do CRM não abrem por lá.
function rotaDosCursos(request: NextRequest) {
  const host = process.env.CURSOS_HOST;
  if (!host || request.headers.get("host") !== host) return null;
  const path = request.nextUrl.pathname;
  if (path.startsWith("/cursos") || path.startsWith("/api/cursos")) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = `/cursos${path === "/" ? "" : path}`;
  return NextResponse.rewrite(url);
}

export async function proxy(request: NextRequest) {
  const cursos = rotaDosCursos(request);
  if (cursos) return cursos;

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Renova a sessão e valida o token. getClaims confere a assinatura do JWT
  // localmente (chaves assimétricas), sem uma ida ao servidor de Auth a cada clique.
  // Não coloque código entre a criação do cliente e esta chamada.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims?.sub ? data.claims : null;

  const path = request.nextUrl.pathname;
  const publica = ROTAS_PUBLICAS.some((r) => path === r || path.startsWith(`${r}/`));

  if (!user && !publica) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|offline.html|marca/|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)"],
};
