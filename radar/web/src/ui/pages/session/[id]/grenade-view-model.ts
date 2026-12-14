import { RadarGrenade, RadarGrenadeKind } from "../../../../backend/definitions";

export const isSmokeEffect = (kind: RadarGrenadeKind): boolean => {
    return kind === "smoke";
};

export const isFireEffect = (kind: RadarGrenadeKind): boolean => {
    return kind === "molotov" || kind === "inferno";
};

export const grenadeRenderPriority = (kind: RadarGrenadeKind): number => {
    if (isSmokeEffect(kind)) {
        return 0;
    }
    if (isFireEffect(kind)) {
        return 2;
    }
    return 1;
};

export type LingeringGrenade = {
    entityId: number;
    kind: RadarGrenadeKind;
    position: [number, number, number];
    expiresAt: number;
};

export const kLingeringGrenadeMs = 700;

export const updateLingeringGrenades = (
    lingering: LingeringGrenade[],
    previousActive: RadarGrenade[],
    currentActive: RadarGrenade[],
    now: number,
): LingeringGrenade[] => {
    const currentIds = new Set(currentActive.map(entry => entry.entityId));
    const kept = lingering.filter(entry => entry.expiresAt > now && !currentIds.has(entry.entityId));
    const removed = previousActive
        .filter(entry => !currentIds.has(entry.entityId))
        .map(entry => ({
            entityId: entry.entityId,
            kind: entry.kind,
            position: entry.position,
            expiresAt: now + kLingeringGrenadeMs,
        }));

    if (removed.length === 0 && kept.length === lingering.length) {
        return lingering;
    }
    return removed.length > 0 ? [...kept, ...removed] : kept;
};
