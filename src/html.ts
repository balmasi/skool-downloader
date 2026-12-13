/**
 * Everything in a generated page that came from the course platform is
 * untrusted. These helpers keep it from becoming markup or script.
 */

export const CSP_META = '<meta http-equiv="Content-Security-Policy" content="default-src \'self\' data: blob:; script-src \'none\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'; img-src \'self\' data: https:; media-src \'self\' blob: https:; frame-src https:; style-src \'self\' \'unsafe-inline\'">';

export function escapeHtml(value: unknown): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Returns the URL if it is http(s), mailto, or a relative path. Anything else
 * (javascript:, data:, vbscript:) becomes "#". The result still needs
 * escapeHtml before it goes into an attribute.
 */
export function safeHref(url: unknown): string {
    const value = String(url ?? '').trim();
    if (/^(https?:|mailto:)/i.test(value)) return value;

    const slash = value.indexOf('/');
    const colon = value.indexOf(':');
    if (colon === -1 || (slash !== -1 && slash < colon)) return value;

    return '#';
}

/**
 * True for an http(s) URL whose host is not loopback, private, link-local,
 * "this network" or an IPv6 literal. Used before fetching remote images.
 */
export function isPublicHttpUrl(u: string): boolean {
    if (!/^https?:\/\//i.test(u)) return false;

    let hostname: string;
    try {
        hostname = new URL(u).hostname.toLowerCase();
    } catch {
        return false;
    }

    if (hostname.length === 0) return false;
    if (hostname === 'localhost' || hostname.endsWith('.localhost')) return false;
    if (hostname.includes(':') || hostname.startsWith('[')) return false;

    const ipv4 = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(hostname);
    if (ipv4) {
        const a = Number(ipv4[1]);
        const b = Number(ipv4[2]);
        if (a === 127 || a === 10 || a === 0) return false;
        if (a === 172 && b >= 16 && b <= 31) return false;
        if (a === 192 && b === 168) return false;
        if (a === 169 && b === 254) return false;
    }

    return true;
}
