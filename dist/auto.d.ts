/**
 * HTTP client for Copilot's private /auto, /meta and /models endpoints.
 * Everything here fails soft: no function throws, errors come back as
 * result objects or undefined.
 */
import { type FusionMetaTiers } from "./tiers.js";
import { type Wire } from "./wire.js";
import type { FetchLike } from "./creds.js";
export interface RouteEntry {
    readonly modelId: string;
    readonly sessionToken: string;
    readonly expiresAtMs: number;
    /** vision support of the picked model: null = unknown */
    readonly vision: boolean | null;
    turns: number;
}
export type RouteResult = {
    readonly ok: true;
    readonly entry: RouteEntry;
} | {
    readonly ok: false;
    readonly reason: string;
    readonly code?: string;
};
export interface RouteRequest {
    readonly baseURL: string;
    readonly token: string;
    readonly credsKey: string;
    readonly sessionID: string;
    readonly variant: string;
    readonly wire: Wire;
    readonly tier: string;
    readonly text: string;
    readonly image: boolean;
    readonly route: "conversation" | "prompt";
}
export interface AutoResponse {
    readonly modelId: string;
    readonly sessionToken: string;
    readonly expiresAtMs: number;
    readonly endpoints: unknown;
    readonly vision: boolean | null;
    readonly hydraScores?: unknown;
    readonly discountedCosts?: unknown;
}
export declare function parseAutoResponse(data: unknown, now: number): AutoResponse | undefined;
/**
 * One client, one fetch wrapper, one header set. Auth is a bearer token;
 * the API version header matches current first-party clients.
 */
export declare class CopilotClient {
    private readonly options;
    constructor(options?: {
        readonly fetchImpl?: FetchLike;
        readonly timeoutMs?: number;
        readonly now?: () => number;
    });
    private get fetchImpl();
    private get now();
    private get timeoutMs();
    private postJson;
    private getJson;
    /** Route a prompt via /auto. Never throws. */
    selectModel(input: {
        baseURL: string;
        token: string;
        prompt: string;
        hasImage: boolean;
        tier: string;
        turnsSinceAnchor: number;
    }): Promise<{
        ok: true;
        auto: AutoResponse;
    } | {
        ok: false;
        reason: string;
        code?: string;
    }>;
    private metaCache;
    private catalogCache;
    /** GET /meta (cached briefly, keyed by host). Undefined on failure. */
    getMeta(baseURL: string, token: string): Promise<FusionMetaTiers | undefined>;
    /** GET /models (cached an hour, keyed by host). Empty map on failure. */
    private getCatalog;
    /** true / false / null when unknown. */
    supportsWire(baseURL: string, token: string, modelId: string, wire: Wire, endpointsFromAuto: unknown): Promise<boolean | null>;
}
