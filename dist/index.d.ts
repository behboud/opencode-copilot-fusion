/**
 * opencode-copilot-fusion
 *
 * Registers a `github-copilot/fusion` model that reproduces GitHub Copilot
 * Fusion behaviour as seen in first-party clients (VS Code, Copilot CLI):
 *
 *   1. The request hits Copilot's router first:  POST {baseURL}/auto
 *      with the last user prompt, `has_image`, and the Fusion tier —
 *      Standard -> `balance`, High -> `hydrafusion` (falls back to classic
 *      Auto `intelligence`), Max -> `hydrafusion-max`.
 *   2. /auto replies with a one-off model pick and a 24h `session_token`.
 *      The inference request is rewritten to the picked model and sent with
 *      `Copilot-Session-Token` — this is what bills Fusion, including the
 *      30% launch discount on paid plans (through 2026-11-30), applied
 *      server-side.
 *   3. Routing is sticky per conversation ("route like the CLI"): the first
 *      primary turn anchors the model; re-route happens on compaction,
 *      token nearing expiry (5 min skew), a variant switch, or an image
 *      prompt when the pinned pick has no vision support.
 *
 * Auth reuses opencode's stored GitHub Copilot credential — no extra token.
 * The unmodified request is always a valid call to the anchor model, so any
 * failure path simply degrades to the anchor instead of breaking the turn.
 */
import { Plugin } from "@opencode/plugin";
declare const _default: Plugin.Plugin;
export default _default;
