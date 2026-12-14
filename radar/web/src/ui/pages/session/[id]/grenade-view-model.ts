import { RadarGrenadeKind } from "../../../../backend/definitions";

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
