// Segunda capa, por instancia (Fluid Compute reutiliza instancias): la
// principal es la regla de rate limit del Firewall de Vercel sobre /api/chat.

const WINDOW_MS = 60_000
const MAX_REQUESTS = 15
const MAX_TRACKED = 5_000

const hits = new Map<string, number[]>()

export function clientIp(headers: Headers): string {
  return headers.get('x-real-ip') ?? headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
}

/** `true` si la IP puede hacer otra petición; registra el intento. */
export function allowRequest(ip: string, now = Date.now()): boolean {
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < WINDOW_MS)
  if (recent.length >= MAX_REQUESTS) {
    hits.set(ip, recent)
    return false
  }
  if (!hits.has(ip) && hits.size >= MAX_TRACKED) hits.clear()
  hits.set(ip, [...recent, now])
  return true
}
