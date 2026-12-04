/**
 * Rewrite an outgoing inference request after /auto routing.
 *
 * Opencode builds the request from the anchor model (fusion's `modelID` is
 * the anchor's wire id), which means the *unmodified* request is always a
 * valid call to the anchor — our fallback path simply leaves it alone.
 * When Fusion routes, we swap `model` to the picked id and attach
 * `Copilot-Session-Token` (this is what bills Fusion, with the paid-plan
 * 30% discount through 2026-11-30).
 *
 * `options.body` (a pre-parsed JSON object) is used when given, so the
 * caller does not have to parse the body twice.
 */
/** Swaps the JSON body. Returns the rewritten Request. */
export async function rewriteRequest(original, options) {
    let parsed = options.body;
    if (parsed === undefined) {
        try {
            parsed = await original.clone().json();
        }
        catch {
            return { ok: false, reason: "request body was not JSON" };
        }
    }
    if (typeof parsed !== "object" || parsed === null) {
        return { ok: false, reason: "request body was not a JSON object" };
    }
    const next = { ...parsed, model: options.modelId };
    if (options.stripTemperature !== false)
        delete next.temperature;
    const headers = new Headers(original.headers);
    headers.delete("content-length");
    try {
        headers.set("Copilot-Session-Token", options.sessionToken);
    }
    catch {
        return { ok: false, reason: "session token contains invalid header characters" };
    }
    return {
        ok: true,
        modelId: options.modelId,
        request: new Request(original, { headers, body: JSON.stringify(next), signal: original.signal }),
    };
}
