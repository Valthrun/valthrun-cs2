import { RadarGrenadeKind, RadarPlayerPawn, RadarState } from "../../../../backend/definitions";
import { LoadedMap } from "../../../../map-info";
import { getMapPosition } from "../../../../map-info/geometry";

export const kGrenadeRadiusWorld: Record<RadarGrenadeKind, number> = {
    smoke: 144,
    inferno: 150,
    he: 350,
    flash: 300,
    decoy: 120,
    molotov: 48,
};

type WorldPosition = [number, number, number];
type PositionedEntity = { entityId: number, position: WorldPosition };

const pushPosition = (
    variables: string[],
    map: LoadedMap,
    prefix: string,
    entityId: number,
    position: WorldPosition,
): void => {
    const mapPosition = getMapPosition(map, position);
    variables.push(`${prefix}-${entityId}-left: ${mapPosition[0]}`);
    variables.push(`${prefix}-${entityId}-top: ${mapPosition[1]}`);
};

const pawnVariables = (map: LoadedMap, pawns: RadarPlayerPawn[]): string[] => {
    const variables: string[] = [];
    for (const { pawnEntityId, position, rotation } of pawns) {
        pushPosition(variables, map, "--pawn", pawnEntityId, position);
        variables.push(`--pawn-${pawnEntityId}-rotate: ${-rotation + 90}deg`);
    }
    return variables;
};

const entityVariables = (map: LoadedMap, prefix: string, entities: PositionedEntity[]): string[] => {
    const variables: string[] = [];
    for (const { entityId, position } of entities) {
        pushPosition(variables, map, prefix, entityId, position);
    }
    return variables;
};

export type RadarCssFrame = {
    variables: string[];

    mapOrigin: [number, number] | null;

    mapRotation: number | null;
};

export const buildRadarCssVariables = (
    map: LoadedMap,
    state: RadarState,
    previousMapOrigin: [number, number] | null,
    previousMapRotation: number | null = null,
): RadarCssFrame => {
    const variables = [
        ...pawnVariables(map, state.playerPawns),
        ...entityVariables(map, "--c4", state.c4Entities),
        ...entityVariables(map, "--weapon", state.droppedWeapons ?? []),
    ];

    const localPlayer = state.playerPawns.find(pawn => pawn.controllerEntityId === state.localControllerEntityId);
    const mapOrigin = localPlayer ? getMapPosition(map, localPlayer.position) : previousMapOrigin;
    const mapRotation = localPlayer ? localPlayer.rotation - 90 : previousMapRotation;

    if (mapOrigin) {
        variables.push(`--map-transform-origin-left: ${mapOrigin[0] / 100}`);
        variables.push(`--map-transform-origin-top: ${mapOrigin[1] / 100}`);

        variables.push(`--map-local-x: ${mapOrigin[0]}%`);
        variables.push(`--map-local-y: ${mapOrigin[1]}%`);
    }

    if (mapRotation !== null) {
        variables.push(`--map-local-rotation: ${mapRotation}deg`);
    }

    return { variables, mapOrigin, mapRotation };
};
