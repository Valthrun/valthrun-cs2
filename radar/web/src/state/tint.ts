
export const kDefaultTintCT = "#0007ff";
export const kDefaultTintT = "#ffc933";
export const kDefaultTintOwn = "#e91e63";
export const kDefaultTintDead = "#8b8f98";

const kHexColor = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const kRgbColor = /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+|\d{1,3}%))?\s*\)$/i;

const kWarned = new Set<string>();

export const normalizeTint = (value: unknown, fallback: string): string => {
    if (typeof value === "string") {
        const candidate = value.trim();
        if (kHexColor.test(candidate) || kRgbColor.test(candidate)) {
            return candidate;
        }

        if (candidate !== "" && !kWarned.has(candidate)) {
            kWarned.add(candidate);
            console.warn(`Ignoring invalid marker color "${candidate}", using "${fallback}" instead.`);
        }
    }

    return fallback;
};
