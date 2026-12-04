/**
 * Resolve opencode's stored GitHub Copilot credential the same way the
 * built-in Copilot provider does, so this plugin never asks the user for a
 * separate token:
 *
 *   connection = ctx.integration.connection.active("github-copilot")
 *   credential = ctx.integration.connection.resolve(connection)
 *   // credential: { type: "oauth", refresh === access, metadata: {...} }
 *
 * baseURL resolution mirrors the built-in (`copilotBaseURL`):
 *   metadata.apiEndpoint (e.g. https://api.business.githubcopilot.com)
 *   ?? https://copilot-api.<enterpriseUrl host> (GHES)
 *   ?? https://api.githubcopilot.com
 */
const COPILOT_INTEGRATION_ID = "github-copilot";
export const DEFAULT_BASE_URL = "https://api.githubcopilot.com";
const HOSTNAME_RE = /^[a-z0-9.-]+$/i;
function parseHostname(raw) {
    let url;
    try {
        url = new URL(raw.includes("://") ? raw : `https://${raw}`);
    }
    catch {
        return undefined;
    }
    if (url.protocol !== "https:")
        return undefined;
    if (url.username || url.password)
        return undefined;
    if (!HOSTNAME_RE.test(url.hostname))
        return undefined;
    if (url.port && !/^\d{2,5}$/.test(url.port))
        return undefined;
    return url.host;
}
function parseOrigin(raw) {
    let url;
    try {
        url = new URL(raw);
    }
    catch {
        return undefined;
    }
    if (url.protocol !== "https:")
        return undefined;
    if (url.username || url.password)
        return undefined;
    if (!HOSTNAME_RE.test(url.hostname))
        return undefined;
    if (url.port && !/^\d{2,5}$/.test(url.port))
        return undefined;
    // Origin only: drop any path, query, fragment.
    return `${url.protocol}//${url.host}`;
}
/** Pure: metadata -> baseURL. Exported for tests. */
export function copilotBaseURLFromMetadata(metadata) {
    if (typeof metadata === "object" && metadata !== null) {
        const record = metadata;
        const endpoint = record.apiEndpoint;
        if (typeof endpoint === "string" && endpoint.trim()) {
            return parseOrigin(endpoint.trim()) ?? DEFAULT_BASE_URL;
        }
        const enterprise = record.enterpriseUrl;
        if (typeof enterprise === "string" && enterprise.trim()) {
            const host = parseHostname(enterprise.trim());
            if (!host)
                return DEFAULT_BASE_URL;
            return parseOrigin(`https://copilot-api.${host}`) ?? DEFAULT_BASE_URL;
        }
    }
    return DEFAULT_BASE_URL;
}
/** Pure: credential -> credentials. Exported for tests. */
export function copilotCredentialsFromCredential(credential) {
    if (!credential || credential.type !== "oauth")
        return undefined;
    const token = typeof credential.refresh === "string" && credential.refresh
        ? credential.refresh
        : typeof credential.access === "string"
            ? credential.access
            : undefined;
    if (!token)
        return undefined;
    return { token, baseURL: copilotBaseURLFromMetadata(credential.metadata) };
}
/**
 * Resolve credentials from an opencode plugin context. Returns undefined
 * when Copilot is not connected (or the stored credential is not an OAuth
 * credential) instead of throwing — the plugin stays inert until the user
 * runs /connect.
 */
export async function resolveCopilotCredentials(integration) {
    try {
        const connection = await integration.connection.active(COPILOT_INTEGRATION_ID);
        if (!connection)
            return undefined;
        const credential = await integration.connection.resolve(connection);
        return copilotCredentialsFromCredential(credential);
    }
    catch {
        return undefined;
    }
}
