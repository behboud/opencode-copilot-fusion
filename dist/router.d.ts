import type { FetchLike } from "./creds.js";
import { type RouteRequest, type RouteResult, type RouteEntry } from "./auto.js";
export { type RouteRequest, type RouteResult, type RouteEntry };
/** Short stable id for a credential, so re-auth invalidates pins. */
export declare function credsKey(token: string, baseURL: string): string;
export declare class FusionRouter {
    private readonly options;
    private readonly cache;
    private readonly inflight;
    private readonly client;
    constructor(options?: {
        readonly fetchImpl?: FetchLike;
        readonly timeoutMs?: number;
        readonly skewMs?: number;
        readonly now?: () => number;
        readonly log?: (...args: string[]) => void;
    });
    private get now();
    private get skewMs();
    private log;
    /** Access to /meta for setup-time variant gating. */
    getMeta(baseURL: string, token: string): Promise<import("./tiers.js").FusionMetaTiers | undefined>;
    private static readonly SEP;
    private static key;
    /** Drop every cached route for a session (used after compaction). */
    invalidateSession(sessionID: string, creds: string): void;
    private static isFresh;
    /**
     * Route a prompt. Non-throwing: failures are reported as
     * `{ ok: false, reason }` so callers degrade to the anchor. Concurrent
     * turns for the same key share one /auto call.
     */
    route(request: RouteRequest): Promise<RouteResult>;
    private routePinned;
    private routeFresh;
    /** Reuse the previous route while it is still valid; otherwise fail. */
    private previousOrFail;
}
