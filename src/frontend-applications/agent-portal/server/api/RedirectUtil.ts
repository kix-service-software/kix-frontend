/**
 * Copyright (C) 2006-2026 KIX Service Software GmbH, https://www.kixdesk.com
 * --
 * This software comes with ABSOLUTELY NO WARRANTY. For details, see
 * the enclosed file LICENSE for license information (GPL3). If you
 * did not receive this file, see https://www.gnu.org/licenses/gpl-3.0.txt.
 * --
 */

/**
 * Central mitigation for CWE-601 (URL Redirection to Untrusted Site) on all
 * login and authentication redirect parameters (KIX-17681).
 *
 * Design rules:
 *  - Fail closed: an untrusted value is treated as if it had not been supplied.
 *  - Never decode: Fastify already decodes query parameters and @fastify/cookie
 *    decodes cookie values exactly once. Decoding again re-opens the
 *    `%252F%252Fevil.com` smuggling hole and throws on malformed input.
 *  - Never coerce: non-string input (arrays from repeated query parameters,
 *    null, objects with toString) is rejected instead of stringified.
 *  - Two distinct trust models:
 *      sanitize()            -> relative, same-origin paths (`redirectUrl`)
 *      sanitizeCallbackUrl() -> absolute, same-host URLs   (OIDC `returnUrl`)
 */
export class RedirectUtil {

    public static readonly DEFAULT = '/';

    /**
     * Browsers strip or normalize control characters and whitespace before
     * navigation, which can be abused to smuggle an absolute URL past a naive
     * leading-slash check (e.g. `/\t/evil.com`). Includes JS whitespace such
     * as NBSP (U+00A0), which browsers also strip.
     */
    private static readonly CONTROL_OR_SPACE = /[\u0000-\u0020\u007F\s]/;

    /**
     * Rejects '.' and '..' path segments instead of relying on browser
     * dot-segment normalization (e.g. `/../http://evil.com`).
     */
    private static readonly DOT_SEGMENT = /(^|\/)\.\.?(\/|$)/;

    /** Trailing slashes of a validated prefix, see sanitize(). */
    private static readonly TRAILING_SLASHES = /\/+$/;

    /**
     * Minimal structural contract so the util stays unit testable without a
     * Fastify request instance.
     */
    private static hostOf(req: unknown): string {
        const headers = (req as { headers?: Record<string, unknown> })?.headers;
        const host = headers?.host;
        return typeof host === 'string' ? host : '';
    }

    /**
     * True for a safe relative target: exactly one leading '/', not '//' or
     * '/\', no control or whitespace characters and no dot segments.
     */
    public static isSafeRelative(value: unknown): value is string {
        return typeof value === 'string'
            && value.startsWith('/')
            && !value.startsWith('//')
            && !value.startsWith('/\\')
            && !RedirectUtil.CONTROL_OR_SPACE.test(value)
            && !RedirectUtil.DOT_SEGMENT.test(value);
    }

    /**
     * Validates an already decoded redirect target and prefixes it with a
     * validated baseRoute.
     *
     * `baseRoute` is validated as well because on the POST /session path it is
     * read from the client controlled `kix-base-route` request header.
     *
     * Trailing slashes are stripped from the validated prefix. Without that a
     * baseRoute of exactly '/' would turn the concatenation into a
     * protocol-relative URL ('//tickets/3' resolves to the foreign host
     * "tickets"), and '/kix/' would yield the inconsistent '/kix//tickets/3'.
     *
     * @param decodedTarget redirect target exactly as it will be navigated
     * @param baseRoute     optional route prefix, '' when not deployed under a sub path
     * @returns a same-origin URL path, never an external target
     */
    public static sanitize(decodedTarget: unknown, baseRoute: unknown = ''): string {
        const base = RedirectUtil.isSafeRelative(baseRoute)
            ? baseRoute.replace(RedirectUtil.TRAILING_SLASHES, '')
            : '';
        const target = RedirectUtil.isSafeRelative(decodedTarget) ? decodedTarget : RedirectUtil.DEFAULT;
        return `${base}${target}`;
    }

    /**
     * Validates an ABSOLUTE callback URL (OIDC `returnUrl`) against the current
     * request host. Unlike sanitize() this allows http(s) but only same-host,
     * because the callback must be reachable by the identity provider.
     *
     * The returned URL is rebuilt from the parsed components, which drops dot
     * segments and any fragment.
     *
     * @param absoluteUrl client supplied absolute callback URL
     * @param req         current request, used for the expected host
     * @param fallback    same-origin URL used whenever the value is untrusted
     */
    public static sanitizeCallbackUrl(absoluteUrl: unknown, req: unknown, fallback: string): string {
        const expectedHost = RedirectUtil.hostOf(req);
        if (!expectedHost || typeof absoluteUrl !== 'string' || !absoluteUrl) {
            return fallback;
        }

        let parsed: URL;
        try {
            parsed = new URL(absoluteUrl);
        } catch {
            // malformed input is treated as "not supplied"
            return fallback;
        }

        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            return fallback;
        }
        if (parsed.host !== expectedHost) {
            return fallback;
        }
        if (!RedirectUtil.isSafeRelative(parsed.pathname)) {
            return fallback;
        }

        return `${parsed.protocol}//${parsed.host}${parsed.pathname}${parsed.search}`;
    }
}
