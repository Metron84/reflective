import { APEX_ORIGIN, subdomainAction } from "@/lib/subdomains";
import { isUltimaAppHost } from "@/lib/ultima/host";

export const ULTIMA_PAUSED_PATH = "/ultima-paused";

const under = (path, prefix) => path === prefix || path.startsWith(`${prefix}/`);

/**
 * What to do with a request while Ultima is paused (ULTIMA_ENABLED = false).
 * gone: 410 with no database or provider work. rewrite: the paused page.
 * redirect: the Ultima subdomain sends visitors to the paused page on the main site.
 * null: not an Ultima request.
 *
 * @param {string|null|undefined} host
 * @param {string} pathname
 * @returns {{ type: "gone" }|{ type: "rewrite", to: string }|{ type: "redirect", to: string }|null}
 */
export function ultimaPausedAction(host, pathname) {
  const path = pathname || "/";
  if (under(path, "/api/ultima") || under(path, "/api/cron/ultima")) return { type: "gone" };
  const ultimaPage = under(path, "/ultima");
  if (isUltimaAppHost(host)) {
    if (ultimaPage || subdomainAction(host, path).type === "rewrite") {
      return { type: "redirect", to: `${APEX_ORIGIN}/ultima` };
    }
    return null;
  }
  return ultimaPage ? { type: "rewrite", to: ULTIMA_PAUSED_PATH } : null;
}
