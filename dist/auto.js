/**
 * HTTP client for Copilot's private /auto, /meta and /models endpoints.
 * Everything here fails soft: no function throws, errors come back as
 * result objects or undefined.
 */
import { COPILOT_API_VERSION, parseFusionMeta } from "./tiers.js";
import { wirePath } from "./wire.js";
const ONE_HOUR_MS = 60 * 60_000;
const META_TTL_MS = 60_000;
const MAX_EXPIRY_MS = 25 * 60 * 60_000;
function endpointsInclude(endpoints, wire) {
    if (!Array.isArray(endpoints))
        return null;
    const list = endpoints.filter((e) => typeof e === "string");
    if (list.length === 0)
        return null;
    const path = wirePath(wire);
    if (list.includes(path))
        return true;
    if (wire === "messages" && list.some((e) => e.endsWith("/messages")))
        return true;
    return false;
}
export function parseAutoResponse(data, now) {
    if (typeof data !== "object" || data === null)
        return undefined;
    const record = data;
    const sessionToken = typeof record.session_token === "string" ? record.session_token.trim() : "";
    const selected = (record.selected_model ?? {});
    const modelId = typeof selected.id === "string" ? selected.id.trim() : "";
    if (!sessionToken || !modelId)
        return undefined;
    // expires_at is unix seconds; clamp to at most 25h ahead so a bogus/ms
    // value cannot pin a dead token forever.
    const rawSec = typeof record.expires_at === "number" && Number.isFinite(record.expires_at) ? record.expires_at : null;
    const expiresAtMs = rawSec === null ? now + 24 * 3600 * 1000 : Math.min(rawSec * 1000, now + MAX_EXPIRY_MS);
    const input = selected.capabilities?.input;
    const vision = Array.isArray(input) ? input.includes("image") || input.includes("image_url") : null;
    return {
        modelId,
        sessionToken,
        expiresAtMs,
        endpoints: selected.supported_endpoints,
        vision,
        hydraScores: record.hydra_scores,
        discountedCosts: record.discounted_costs,
    };
}
/**
 * One client, one fetch wrapper, one header set. Auth is a bearer token;
 * the API version header matches current first-party clients.
 */
export class CopilotClient {
    options;
    constructor(options = {}) {
        this.options = options;
    }
    get fetchImpl() {
        return this.options.fetchImpl ?? ((input, init) => globalThis.fetch(input, init));
    }
    get now() {
        return this.options.now?.() ?? Date.now();
    }
    get timeoutMs() {
        return this.options.timeoutMs ?? 5_000;
    }
    async postJson(url, token, body) {
        let response;
        try {
            response = await this.fetchImpl(url, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                    "X-GitHub-Api-Version": COPILOT_API_VERSION,
                },
                body: JSON.stringify(body),
                signal: AbortSignal.timeout(this.timeoutMs),
            });
        }
        catch (error) {
            return { ok: false, reason: `network error: ${describeError(error)}`, code: "network" };
        }
        if (!response.ok) {
            // Do not echo the upstream body: it can contain prompt fragments.
            return { ok: false, reason: `HTTP ${response.status}`, code: `http_${response.status}` };
        }
        try {
            return { ok: true, data: await response.json() };
        }
        catch {
            return { ok: false, reason: "response was not JSON", code: "bad_json" };
        }
    }
    async getJson(url, token) {
        try {
            const response = await this.fetchImpl(url, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "X-GitHub-Api-Version": COPILOT_API_VERSION,
                },
                signal: AbortSignal.timeout(this.timeoutMs),
            });
            if (!response.ok)
                return undefined;
            return await response.json();
        }
        catch {
            return undefined;
        }
    }
    /** Route a prompt via /auto. Never throws. */
    async selectModel(input) {
        const payload = {
            prompt: input.prompt.trim() === "" ? "Continue." : input.prompt,
            tier: input.tier,
            multi_turn: { routing_intent: "anchor", turns_since_anchor: input.turnsSinceAnchor },
        };
        if (input.hasImage)
            payload.has_image = true;
        const result = await this.postJson(`${input.baseURL}/auto`, input.token, payload);
        if (!result.ok)
            return result;
        const parsed = parseAutoResponse(result.data, this.now);
        if (!parsed)
            return { ok: false, reason: "response missing session_token or selected_model.id", code: "bad_shape" };
        return { ok: true, auto: parsed };
    }
    metaCache;
    catalogCache;
    /** GET /meta (cached briefly, keyed by host). Undefined on failure. */
    async getMeta(baseURL, token) {
        if (this.metaCache && this.now - this.metaCache.at < META_TTL_MS && this.metaCache.baseURL === baseURL) {
            return this.metaCache.value;
        }
        const value = await this.getJson(`${baseURL}/meta`, token).then(parseFusionMeta);
        this.metaCache = { value, at: this.now, baseURL };
        return value;
    }
    /** GET /models (cached an hour, keyed by host). Empty map on failure. */
    async getCatalog(baseURL, token) {
        if (this.catalogCache && this.now - this.catalogCache.at < ONE_HOUR_MS && this.catalogCache.baseURL === baseURL) {
            return this.catalogCache.value;
        }
        const value = new Map();
        const payload = (await this.getJson(`${baseURL}/models`, token));
        if (Array.isArray(payload?.data)) {
            for (const raw of payload.data) {
                if (typeof raw !== "object" || raw === null)
                    continue;
                const item = raw;
                if (typeof item.id !== "string")
                    continue;
                const endpoints = Array.isArray(item.supported_endpoints)
                    ? item.supported_endpoints.filter((e) => typeof e === "string")
                    : null;
                value.set(item.id, endpoints);
            }
        }
        this.catalogCache = { value, at: this.now, baseURL };
        return value;
    }
    /** true / false / null when unknown. */
    async supportsWire(baseURL, token, modelId, wire, endpointsFromAuto) {
        const direct = endpointsInclude(endpointsFromAuto, wire);
        if (direct !== null)
            return direct;
        const catalog = await this.getCatalog(baseURL, token);
        return endpointsInclude(catalog.get(modelId) ?? null, wire);
    }
}
function describeError(error) {
    if (error instanceof Error)
        return error.message;
    return String(error);
}
