/**
 * Wire model. The wire decides which request format crosses the wire for a
 * given model; the plugin derives it from the anchor (never from the body).
 */
export type Wire = "responses" | "chat" | "messages";
export declare function wirePath(wire: Wire): string;
/**
 * Derive an anchor model's wire from its package / `settings.endpoint`.
 * The gpt >= 5 / mai / grok heuristic matches the built-in Copilot provider.
 */
export declare function wireOfAnchor(anchor: {
    package?: string;
    settings?: Record<string, unknown>;
    modelID?: string;
}): Wire;
