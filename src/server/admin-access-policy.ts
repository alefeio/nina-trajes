/** Administrative writes are initiated by the site's same-origin browser UI.
 * Do not derive the allowlist from request-controlled Host or forwarded headers. */
export function trustedAdminOrigins(env: NodeJS.ProcessEnv = process.env): Set<string> {
    const candidates = [env.NEXTAUTH_URL, env.VERCEL_URL && `https://${env.VERCEL_URL}`,
        env.VERCEL_PROJECT_PRODUCTION_URL && `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`];
    if (env.VERCEL_ENV === 'production') candidates.push('https://ninatrajes.com.br', 'https://www.ninatrajes.com.br');
    const origins = new Set<string>();
    for (const value of candidates) {
        if (!value) continue;
        try {
            const url = new URL(value);
            if (url.protocol === 'https:' || (url.protocol === 'http:' &&
                ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))) origins.add(url.origin);
        } catch { /* invalid configuration is never trusted */ }
    }
    return origins;
}

export function adminRequestOriginAllowed(
    method: string, origin: string | string[] | undefined, fetchSite: string | string[] | undefined,
    env: NodeJS.ProcessEnv = process.env,
): boolean {
    if (Array.isArray(origin) || Array.isArray(fetchSite) || fetchSite === 'cross-site' || fetchSite === 'same-site') return false;
    if (method === 'GET' || method === 'HEAD') return origin === undefined || trustedAdminOrigins(env).has(origin);
    // Fail closed for browser mutations without a verifiable Origin.
    return typeof origin === 'string' && trustedAdminOrigins(env).has(origin);
}
