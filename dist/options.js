/** Plugin options (opencode.json `plugins[].options`). */
const DEFAULTS = {
    route: "conversation",
    stripTemperature: true,
    timeoutMs: 5_000,
    skewMs: 5 * 60_000,
    debug: false,
};
export const DEFAULT_FUSION_OPTIONS = { anchorModel: undefined, ...DEFAULTS };
function pickString(record, key) {
    const value = record[key];
    return typeof value === "string" && value.trim() ? value.trim() : undefined;
}
function pickBoolean(record, key, fallback) {
    const value = record[key];
    return typeof value === "boolean" ? value : fallback;
}
function pickNumber(record, key, fallback, min, max) {
    const value = record[key];
    return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max
        ? Math.floor(value)
        : fallback;
}
/** Lenient parse — bad values fall back to defaults, never throw. */
export function parseFusionOptions(raw) {
    const record = (typeof raw === "object" && raw !== null ? raw : {});
    return {
        anchorModel: pickString(record, "anchorModel"),
        route: pickString(record, "route") === "prompt" ? "prompt" : "conversation",
        stripTemperature: pickBoolean(record, "stripTemperature", DEFAULTS.stripTemperature),
        timeoutMs: pickNumber(record, "timeoutMs", DEFAULTS.timeoutMs, 500, 60_000),
        skewMs: pickNumber(record, "skewMs", DEFAULTS.skewMs, 0, 24 * 60 * 60_000),
        debug: pickBoolean(record, "debug", DEFAULTS.debug) || process.env.FUSION_DEBUG === "1",
    };
}
