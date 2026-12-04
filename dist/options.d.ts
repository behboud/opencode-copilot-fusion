/** Plugin options (opencode.json `plugins[].options`). */
export interface FusionOptions {
    /** Anchor model id — the catalog model your fusion model impersonates on the wire. */
    readonly anchorModel?: string;
    /** Routing granularity: "conversation" (sticky, default) or "prompt". */
    readonly route: "conversation" | "prompt";
    /** Drop `temperature` from routed requests (some routed models 400 on it). */
    readonly stripTemperature: boolean;
    /** /auto request timeout. */
    readonly timeoutMs: number;
    /** Re-route when the session token is within this many ms of expiry. */
    readonly skewMs: number;
    /** Verbose logging to stderr. */
    readonly debug: boolean;
}
export declare const DEFAULT_FUSION_OPTIONS: FusionOptions;
/** Lenient parse — bad values fall back to defaults, never throw. */
export declare function parseFusionOptions(raw: unknown): FusionOptions;
