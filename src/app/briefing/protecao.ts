import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const segredo = () => process.env.SUPABASE_SERVICE_ROLE_KEY ?? "umami";

/** Carimbo de quando o formulário foi aberto, assinado para não ser forjado. */
export function carimboInicio() {
  const ts = String(Date.now());
  return `${ts}.${createHmac("sha256", segredo()).update(ts).digest("hex").slice(0, 32)}`;
}

/** Segundos desde que o formulário foi aberto, ou null se o carimbo for inválido. */
export function segundosDesde(carimbo: string) {
  const [ts, assinatura] = carimbo.split(".");
  if (!ts || !assinatura) return null;
  const esperado = createHmac("sha256", segredo()).update(ts).digest("hex").slice(0, 32);
  if (assinatura.length !== esperado.length || !timingSafeEqual(Buffer.from(assinatura), Buffer.from(esperado))) return null;
  return (Date.now() - Number(ts)) / 1000;
}

/** IP do visitante transformado em código (não guardamos o IP em si). */
export function codigoDoIp(ip: string) {
  return createHmac("sha256", segredo()).update(`ip:${ip}`).digest("hex").slice(0, 40);
}
