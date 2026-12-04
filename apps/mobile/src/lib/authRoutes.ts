/**
 * Rotas que exigem sessão (jogo online). O modo offline continua acessível a
 * convidados; tudo o que depende de outros jogadores reais fica atrás do login.
 */
const ONLINE_ROUTE_PREFIXES = ['/rooms', '/match', '/friends'] as const;

/** True quando o caminho pertence a uma rota de jogo online. */
export function isOnlineRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return ONLINE_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
