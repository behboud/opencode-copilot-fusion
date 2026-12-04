/**
 * Fusion tier vocabulary.
 *
 * Copilot Fusion is presented to users as three effort levels — Standard,
 * High, Max — but on the wire they are carried by the virtual `auto` model
 * and selected with the `tier` field of `POST /auto`:
 *
 *   Fusion Standard -> balance
 *   Fusion High     -> hydrafusion (falls back to `intelligence` when
 *                      HydraFusion is not offered on the account)
 *   Fusion Max      -> hydrafusion-max (no fallback)
 *
 * Those values come from VS Code's own managed `fusionTier` mapping
 * (`copilotManagedModelConfiguration.ts`): standard -> [balance],
 * high -> [hydrafusion, intelligence], max -> [hydrafusion-max].
 * `efficiency` / `balance` / `intelligence` / `fast` are the classic Auto
 * tiers; only `balance` doubles as a Fusion tier.
 *
 * The 30% Fusion discount (paid plans, through 2026-11-30) is applied
 * server-side to Fusion tier usage; clients never send a discount flag.
 */
export const FUSION_TIERS = [
    { variant: "standard", wire: "balance", effort: "low", label: "Fusion Standard" },
    { variant: "high", wire: "hydrafusion", fallbackWire: "intelligence", effort: "high", label: "Fusion High" },
    { variant: "max", wire: "hydrafusion-max", effort: "xhigh", label: "Fusion Max" },
];
export function isFusionVariant(value) {
    return value === "standard" || value === "high" || value === "max";
}
/** Returns the variant or undefined for anything unrecognized. */
export function normalizeVariant(value) {
    return isFusionVariant(value) ? value : undefined;
}
/**
 * Resolve the wire tier for a variant against /meta tier availability.
 * Unknown / missing / failing /meta never blocks routing — the server gets
 * the canonical tier and will reject it with a clear error if the account
 * cannot run it.
 * Returns null only when /meta is reachable AND the tier is known to be
 * disabled with no usable fallback.
 */
export function resolveWireTier(variant, byId) {
    const spec = FUSION_TIERS.find((t) => t.variant === variant);
    if (!byId)
        return { wire: spec.wire, degraded: false };
    const enabled = (id) => byId[id];
    if (enabled(spec.wire))
        return { wire: spec.wire, degraded: false };
    if (variant === "high" && spec.fallbackWire && enabled(spec.fallbackWire) === true) {
        return { wire: spec.fallbackWire, degraded: true };
    }
    if (enabled(spec.wire) === false)
        return null;
    // Not listed by /meta at all — let the server decide.
    return { wire: spec.wire, degraded: false };
}
/**
 * Parse GET /meta into tier availability. Returns undefined when the document
 * is absent/unrecognised (caller treats tiers as "unknown", not "disabled").
 */
export function parseFusionMeta(payload) {
    if (typeof payload !== "object" || payload === null)
        return undefined;
    const tiers = payload.auto?.tiers;
    if (!Array.isArray(tiers))
        return undefined;
    const byId = {};
    let fusionOffered = false;
    for (const raw of tiers) {
        if (typeof raw !== "object" || raw === null)
            continue;
        const tier = raw;
        if (typeof tier.id !== "string")
            continue;
        // Unknown shape is not "disabled" — only a real boolean counts.
        if (typeof tier.status?.enabled === "boolean") {
            byId[tier.id] = tier.status.enabled;
            if (tier.type === "fusion" && tier.status.enabled)
                fusionOffered = true;
        }
    }
    return { byId, fusionOffered };
}
/** /auto `X-GitHub-Api-Version` used by the current first-party clients. */
export const COPILOT_API_VERSION = "2026-08-01";
