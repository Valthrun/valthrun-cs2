import { Box, Typography, useMediaQuery } from "@mui/material";
import * as React from "react";
import { UpdateStatistics } from "../../../../backend/connection";
import { LoadedMap, loadMap } from "../../../../map-info";
import { getMapLevel, getMapPosition, getMapLevelImage, getMapRadiusPercent, getOtherVerticalLevel, resetMapVolumeCache } from "../../../../map-info/geometry";
import ImageBomb from "../../../../assets/bomb.png";
import { useAppSelector } from "../../../../state";
import { kDefaultTintCT, kDefaultTintDead, kDefaultTintOwn, kDefaultTintT, normalizeTint } from "../../../../state/tint";
import BombIndicator from "../../../components/bomb/bomb-indicator";
import IconPlayerDead from "./icon_player_dead.svg";
import IconPlayer from "./icon_player.svg";
import { RadarGrenade, RadarGrenadeKind } from "../../../../backend/definitions";
import SizedContainer, { ContainerSize } from "../../../components/container/sized-container";
import SquareContainer, { useSquareSize } from "../../../components/container/square-container";
import { useQuery } from "react-query";
import { useSubscriberClient } from "../../../components/connection";
import { shallowEqual } from "../../../utils/compare";
import { AssetIcon, getRadarIcon, GunIcon } from "../../../utils/assets";
import { PlayerList, kPlayerListLaneWidth } from "./player-list";
import { useGrenadeArea } from "./grenade-area";
import { grenadeRenderPriority, isFireEffect, isSmokeEffect } from "./grenade-view-model";
import { healthColor } from "./player-view-model";
import { buildRadarCssVariables, kGrenadeRadiusWorld } from "./radar-css";
import { useRadarState } from "./use-radar-state";
import { kSettingsPanelLane, kUiTokens } from "../../../theme";
import ZoomControl from "../../../components/radar/zoom-control";

const kGrenadeLineColor: Record<RadarGrenadeKind, string> = {
    smoke: "rgba(225, 232, 245, .55)",
    he: "rgba(255, 213, 0, .55)",
    flash: "rgba(64, 196, 255, .55)",
    decoy: "rgba(176, 176, 176, .55)",
    molotov: "rgba(255, 111, 0, .60)",
    inferno: "rgba(255, 61, 0, .65)",
};

const kDroppedUtilityLineColor = new Map<string, string>([
    ["smokegrenade", kGrenadeLineColor.smoke],
    ["smoke", kGrenadeLineColor.smoke],
    ["flashbang", kGrenadeLineColor.flash],
    ["flash", kGrenadeLineColor.flash],
    ["hegrenade", kGrenadeLineColor.he],
    ["hzgrenade", kGrenadeLineColor.he],
    ["decoy", kGrenadeLineColor.decoy],
    ["molotov", kGrenadeLineColor.molotov],
    ["incendiary", kGrenadeLineColor.inferno],
    ["incgrenade", kGrenadeLineColor.inferno],
]);

const useQueryMap = (worldName: string) => {
    return useQuery({
        queryKey: ["map-info", worldName],
        queryFn: async () => await loadMap(worldName),
        enabled: !worldName.includes("empty")
    });
};

export const useCurrentMap = () => {
    const worldName = useRadarState(
        React.useCallback(state => state.worldName, [])
    );
    return useQueryMap(worldName).data ?? null;
}

const CenteredOverlay = (props: { children: React.ReactNode }) => (
    <Box sx={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        {props.children}
    </Box>
);

const StatusText = (props: { color: string, children: React.ReactNode }) => (
    <Typography variant={"h5"} sx={{ alignSelf: "center", color: props.color, fontSize: 13, fontWeight: 500 }}>
        <Box component="span" sx={{ color: "primary.main", mr: 1 }}>&gt;</Box>
        {props.children}
    </Typography>
);

const MapStatusView = React.memo((props: {
    isInMatch: boolean,
    queryMap: { isLoading: boolean, isError: boolean, isSuccess: boolean, data?: LoadedMap },
}) => {
    const { isInMatch, queryMap } = props;

    if (!isInMatch) {
        return <CenteredOverlay><StatusText color="grey.500">waiting for match</StatusText></CenteredOverlay>;
    }

    if (queryMap.isLoading) {
        return <CenteredOverlay><StatusText color="grey.500">loading map info</StatusText></CenteredOverlay>;
    }

    if (queryMap.isError) {
        return (
            <CenteredOverlay>
                <StatusText color="palette.error.dark">
                    Failed to load map.<br />
                    Lookup the console for more details.
                </StatusText>
            </CenteredOverlay>
        );
    }

    if (queryMap.isSuccess && !queryMap.data) {
        return <CenteredOverlay><StatusText color="error.dark">Map Unknown</StatusText></CenteredOverlay>;
    }

    return null;
});

export const RadarRenderer = React.memo(() => {
    const client = useSubscriberClient();
    const worldName = useRadarState(React.useCallback(state => state.worldName, []));
    const queryMap = useQueryMap(worldName);

    const [displayBombDetails, displayStatistics, highContrast, reduceMotion] = useAppSelector(state => [
        state.radarSettings.displayBombDetails,
        state.radarSettings.displayStatistics,
        state.radarSettings.highContrast,
        state.radarSettings.reduceMotion,
    ], shallowEqual);
    const padding = useAppSelector(state => state.radarSettings.disablePadding ? 0 : 2);

    const renderStatistics = React.useMemo(() => new UpdateStatistics(), []);
    const isInMatch = !worldName.includes("empty");
    return (
        <Box
            className={reduceMotion ? "radar-reduce-motion" : undefined}
            sx={{
                height: "100%",
                width: "100%",

                display: "flex",
                flexDirection: "column",

                p: padding,

                "--panel-bg": highContrast ? kUiTokens.panelBgContrast : kUiTokens.panelBg,
                "--panel-border": highContrast ? kUiTokens.panelBorderContrast : kUiTokens.panelBorder,
                "--update-interval": reduceMotion ? "0ms" : "50ms",
            }}
        >
            <Box
                sx={{
                    height: "100%",
                    width: "100%",

                    display: "flex",
                    flexDirection: "row",

                    position: "relative",
                    p: 1,
                }}
            >
                <Box
                    sx={{
                        position: "absolute",
                        zIndex: 1,

                        top: "1em",
                        left: 0,
                        right: 0,

                        display: "flex",
                        flexDirection: "row",
                        justifyContent: "center",
                    }}
                >
                    {displayBombDetails && <RenderBombIndicator />}
                </Box>

                {isInMatch && queryMap.isSuccess && queryMap.data ? (
                    <MapContainer renderStatistics={renderStatistics} />
                ) : (
                    <MapStatusView isInMatch={isInMatch} queryMap={queryMap} />
                )}
                {displayStatistics && (
                    <Box sx={{
                        position: "absolute",
                        top: 0,
                        left: 0,

                        display: "flex",
                        flexDirection: "column",

                        zIndex: 1,
                        border: "1px solid",
                        borderColor: "var(--panel-border)",
                        borderRadius: 0,
                        backgroundColor: "var(--panel-bg)",
                        p: 1.25,

                        minHeight: "1em",
                        width: "15em",
                    }}>
                        <Typography variant="caption" color="text.secondary">Updates</Typography>
                        <DisplayStatistics statistics={client.stateUpdateStatistics} />

                        <Typography variant="caption" color="text.secondary" sx={{ mt: .5 }}>Renderer</Typography>
                        <DisplayStatistics statistics={renderStatistics} />
                    </Box>
                )}
                <PlayerList />
                <ZoomControl />
            </Box>
        </Box>
    );
});

const RenderBombIndicator = React.memo(() => {
    const plantedC4 = useRadarState(React.useCallback(state => state.plantedC4, []));
    if (!plantedC4) {
        return null;
    }

    return (
        <BombIndicator state={plantedC4.state} />
    );
});

let kLastLocalMapLevel: { mapName: string, level: string } | null = null;

const useLocalMapLevel = (currentMap: LoadedMap): string => {
    const localLevel = useRadarState(React.useCallback(state => {
        const position = state.playerPawns.find(pawn => pawn.controllerEntityId === state.localControllerEntityId)?.position;
        return position ? getMapLevel(currentMap, position) : null;
    }, [currentMap]));

    if (localLevel) {
        kLastLocalMapLevel = { mapName: currentMap.mapName, level: localLevel };
    }

    const stickyLevel = kLastLocalMapLevel?.mapName === currentMap.mapName ? kLastLocalMapLevel.level : null;
    return localLevel ?? stickyLevel ?? "default";
};

const usePlayerListLanes = (): [number, number] => {
    const showPlayerList = useAppSelector(state => state.radarSettings.showPlayerList);
    const settingsOpen = useAppSelector(state => state.radarSettings.dialogOpen);
    const [hasTList, hasCtList] = useRadarState(React.useCallback(state => {
        const players = state.players ?? [];
        return [
            players.some(player => player.teamId === 2),
            players.some(player => player.teamId === 3),
        ];
    }, []));
    const narrow = useMediaQuery("(max-width: 720px)");

    const listsVisible = showPlayerList && !settingsOpen;
    return [
        listsVisible && hasTList ? kPlayerListLaneWidth : 0,
        (listsVisible && hasCtList ? kPlayerListLaneWidth : 0) + (settingsOpen && !narrow ? kSettingsPanelLane : 0),
    ];
};

const MapLevelsView = React.memo((props: {
    size: ContainerSize,
    currentMap: LoadedMap,
    localMapLevel: string,
    showAllLayers: boolean,
    showLevelOverlap: boolean,
    levelOverlapOpacity: number,
}) => {
    const { size, currentMap, localMapLevel, showAllLayers, showLevelOverlap, levelOverlapOpacity } = props;
    const isVolume = currentMap.volumes.some(volume => volume.name === localMapLevel);

    if (showAllLayers && !showLevelOverlap && currentMap.verticalSections.length > 1 && !isVolume) {
        const minAxis = Math.min(size.width, size.height);
        const maxAxis = Math.max(size.width, size.height);
        const squareSize = Math.min(minAxis, maxAxis / 2);

        return (
            <Box sx={{
                display: "flex",
                flexDirection: "row",
                flexWrap: "wrap",

                justifyContent: "center",
                alignSelf: "center",
            }}>
                {currentMap.verticalSections.map(section => (
                    <SquareContainer squareSize={squareSize} key={section.name} sx={{ overflow: "hidden" }}>
                        <MapLevel level={section.name} />
                    </SquareContainer>
                ))}
            </Box>
        );
    }

    return (
        <SquareContainer
            squareSize={Math.min(size.width, size.height)}
            sx={{
                alignSelf: "center",
                overflow: "hidden",
            }}
        >
            <MapLevel
                level={localMapLevel}
                overlap={showLevelOverlap ? levelOverlapOpacity : undefined}
            />
        </SquareContainer>
    );
});

const MapContainer = React.memo((props: { renderStatistics: UpdateStatistics }) => {
    const refContainer = React.useRef(null);

    const currentMap = useCurrentMap();
    const [showAllLayers, showLevelOverlap, levelOverlapOpacity, marginLeft, marginRight, marginTop, marginBottom] = useAppSelector(state => [
        state.radarSettings.showAllLayers,
        state.radarSettings.showLevelOverlap,
        state.radarSettings.levelOverlapOpacity,
        state.radarSettings.mapMarginLeft,
        state.radarSettings.mapMarginRight,
        state.radarSettings.mapMarginTop,
        state.radarSettings.mapMarginBottom,
    ], shallowEqual);

    const localMapLevel = useLocalMapLevel(currentMap);
    const [laneLeft, laneRight] = usePlayerListLanes();

    React.useEffect(() => resetMapVolumeCache(), [currentMap]);

    return (
        <React.Fragment>
            <CssVariableProvider targetRef={refContainer} renderStatistics={props.renderStatistics} />
            <SizedContainer ref={refContainer} sx={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",

                left: `calc(${marginLeft}% + ${laneLeft}px)`,
                right: `calc(${marginRight}% + ${laneRight}px)`,
                top: `${marginTop}%`,
                bottom: `${marginBottom}%`,
            }}>
                {size => (
                    <MapLevelsView
                        size={size}
                        currentMap={currentMap}
                        localMapLevel={localMapLevel}
                        showAllLayers={showAllLayers}
                        showLevelOverlap={showLevelOverlap}
                        levelOverlapOpacity={levelOverlapOpacity}
                    />
                )}
            </SizedContainer>
        </React.Fragment>
    );
});

const MapImage = React.memo((props: { level: string }) => {
    const currentMap = useCurrentMap();
    const mapStyle = useAppSelector(state => state.radarSettings.mapStyle);
    const image = React.useMemo(() => getMapLevelImage(currentMap, mapStyle, props.level), [currentMap, mapStyle, props.level]);
    return (
        <Box
            sx={{
                height: "100%",
                width: "100%",
                backgroundColor: "transparent",
                backgroundImage: `url("${image ?? ""}"), radial-gradient(rgba(148, 163, 184, .16) 1px, transparent 1px)`,
                backgroundPosition: "center, 0 0",
                backgroundSize: "cover, 24px 24px",
                backgroundRepeat: "no-repeat, repeat",
            }}
        />
    );
});

const CssVariableProvider = (props: { targetRef: React.RefObject<HTMLElement>, renderStatistics: UpdateStatistics }): null => {
    const { targetRef, renderStatistics } = props;

    const currentMap = useCurrentMap();
    const subscriber = useSubscriberClient();

    React.useEffect(() => {
        const target = targetRef.current;
        if (!target) {
            return;
        }

        let currentRequestFrame: number | null = null;
        let lastMapOrigin: [number, number] | null = null;
        let lastMapRotation: number | null = null;

        const executeFrame = () => {
            currentRequestFrame = null;

            const state = subscriber.getCurrentRadarState();
            if (!state) {
                return;
            }

            renderStatistics.logUpdate();

            const frame = buildRadarCssVariables(currentMap, state, lastMapOrigin, lastMapRotation);
            lastMapOrigin = frame.mapOrigin;
            lastMapRotation = frame.mapRotation;
            target.setAttribute("style", frame.variables.join(";\n"));
        };

        const unsubscrbe = subscriber.events.on("radar.state", () => {
            if (!currentRequestFrame) {
                currentRequestFrame = requestAnimationFrame(executeFrame);
            }
        });

        return () => {
            unsubscrbe();
            if (currentRequestFrame) {
                cancelAnimationFrame(currentRequestFrame);
                currentRequestFrame = null;
            }
        };
    }, [targetRef, renderStatistics, subscriber, currentMap]);
    return null;
};

const MapEntitiesView = React.memo((props: {
    map: LoadedMap,
    level: string,
    idPrefix: string,
    pawnIds: number[],
    c4Ids: number[],
    droppedWeaponIds: number[],
    grenadeIds: number[],
    plantedC4Position: [number, number, number] | null,
    showDroppedWeapons: boolean,
    showGrenades: boolean,
    showC4: boolean,
}) => {
    const { map, level, idPrefix, pawnIds, c4Ids, droppedWeaponIds, grenadeIds, plantedC4Position, showDroppedWeapons, showGrenades, showC4 } = props;

    return (
        <>
            <MapImage level={level} />
            {showDroppedWeapons && droppedWeaponIds.map(entityId => <MapDroppedUtilityLine key={`${idPrefix}weapon-line-${entityId}`} entityId={entityId} />)}
            {showDroppedWeapons && droppedWeaponIds.map(entityId => <MapDroppedWeapon key={`${idPrefix}weapon-${entityId}`} entityId={entityId} />)}
            {showGrenades && grenadeIds.map(entityId => <MapGrenadeCircle key={`${idPrefix}grenade-${entityId}`} entityId={entityId} level={level} />)}
            {showGrenades && <MapLingeringGrenades level={level} />}
            {showGrenades && grenadeIds.map(entityId => <MapGrenadeLine key={`${idPrefix}grenade-line-${entityId}`} entityId={entityId} />)}
            {pawnIds.map(pawnId => <MapPlayerPawn key={`${idPrefix}pawn-${pawnId}`} pawnId={pawnId} />)}
            {showC4 && c4Ids.map(entityId => <MapC4 key={`${idPrefix}c4-${entityId}`} entityId={entityId} />)}
            {showC4 && plantedC4Position ? <MapIconC4 position={getMapPosition(map, plantedC4Position)} key={`${idPrefix}planted-c4`} /> : null}
        </>
    );
});

const MapLevel = React.memo((props: { level: string, overlap?: number }) => {
    const { level, overlap } = props;
    const currentMap = useCurrentMap();

    const otherLevel = React.useMemo(
        () => (overlap === undefined ? null : getOtherVerticalLevel(currentMap, level)),
        [overlap, currentMap, level],
    );
    const otherOpacity = React.useMemo(() => {
        if (overlap === undefined || !otherLevel) {
            return 0;
        }

        return otherLevel.isAbove ? overlap * 0.35 : overlap;
    }, [overlap, otherLevel]);

    const visiblePawnIds = useRadarState(React.useCallback(state => state.playerPawns.filter(pawn => getMapLevel(currentMap, pawn.position) === level).map(pawn => pawn.pawnEntityId), [currentMap, level]));
    const visibleC4EntityIds = useRadarState(React.useCallback(state => state.c4Entities.filter(entity => getMapLevel(currentMap, entity.position) === level).map(entity => entity.entityId), [currentMap, level]));
    const plantedC4Position = useRadarState(React.useCallback(state => state.plantedC4 && getMapLevel(currentMap, state.plantedC4.position) === level ? state.plantedC4.position : null, [currentMap, level]));

    const otherPawnIds = useRadarState(React.useCallback(
        state => otherLevel ? state.playerPawns.filter(pawn => getMapLevel(currentMap, pawn.position) === otherLevel.level).map(pawn => pawn.pawnEntityId) : [],
        [currentMap, otherLevel],
    ));
    const otherC4EntityIds = useRadarState(React.useCallback(
        state => otherLevel ? state.c4Entities.filter(entity => getMapLevel(currentMap, entity.position) === otherLevel.level).map(entity => entity.entityId) : [],
        [currentMap, otherLevel],
    ));
    const otherPlantedC4Position = useRadarState(React.useCallback(
        state => otherLevel && state.plantedC4 && getMapLevel(currentMap, state.plantedC4.position) === otherLevel.level ? state.plantedC4.position : null,
        [currentMap, otherLevel],
    ));

    const visibleDroppedWeaponIds = useRadarState(React.useCallback(
        state => (state.droppedWeapons ?? []).filter(entry => getMapLevel(currentMap, entry.position) === level).map(entry => entry.entityId),
        [currentMap, level],
    ));
    const visibleGrenadeIds = useRadarState(React.useCallback(
        state => (state.grenades ?? [])
            .filter(entry => getMapLevel(currentMap, entry.position) === level)
            .sort((left, right) => grenadeRenderPriority(left.kind) - grenadeRenderPriority(right.kind))
            .map(entry => entry.entityId),
        [currentMap, level],
    ));
    const otherDroppedWeaponIds = useRadarState(React.useCallback(
        state => otherLevel ? (state.droppedWeapons ?? []).filter(entry => getMapLevel(currentMap, entry.position) === otherLevel.level).map(entry => entry.entityId) : [],
        [currentMap, otherLevel],
    ));
    const otherGrenadeIds = useRadarState(React.useCallback(
        state => otherLevel
            ? (state.grenades ?? [])
                .filter(entry => getMapLevel(currentMap, entry.position) === otherLevel.level)
                .sort((left, right) => grenadeRenderPriority(left.kind) - grenadeRenderPriority(right.kind))
                .map(entry => entry.entityId)
            : [],
        [currentMap, otherLevel],
    ));

    const [mapScale, centerOnLocal, rotateWithLocal] = useAppSelector(state => [
        state.radarSettings.mapScale,
        state.radarSettings.centerOnLocal,
        state.radarSettings.rotateWithLocal,
    ], shallowEqual);
    const [showDroppedWeapons, showGrenades, showC4] = useAppSelector(state => [
        state.radarSettings.showDroppedWeapons,
        state.radarSettings.showGrenades,
        state.radarSettings.showC4,
    ], shallowEqual);

    const transformParts: string[] = [];
    if (centerOnLocal) {
        transformParts.push("translate(calc(50% - var(--map-local-x, 50%)), calc(50% - var(--map-local-y, 50%)))");
    }
    if (rotateWithLocal) {
        transformParts.push("rotate(var(--map-local-rotation, 0deg))");
    }
    transformParts.push(`scale(${mapScale})`);

    return (
        <Box
            sx={{
                position: "relative",

                transformOrigin: "calc(var(--map-transform-origin-left) * var(--square-size)) calc(var(--map-transform-origin-top) * var(--square-size))",
                transform: transformParts.join(" "),
                willChange: "transform",
                transition: "all var(--update-interval) linear",

                "--map-counter-rotation": rotateWithLocal ? "calc(-1 * var(--map-local-rotation, 0deg))" : "0deg",

                height: "100%",
                width: "100%",

                "svg": {
                    transition: "all var(--update-interval) linear"
                }
            }}
        >
            {otherLevel && otherOpacity > 0 && (
                <Box
                    sx={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        opacity: otherOpacity,
                        pointerEvents: "none",
                    }}
                >
                    <MapEntitiesView
                        map={currentMap}
                        level={otherLevel.level}
                        idPrefix="other-"
                        pawnIds={otherPawnIds}
                        c4Ids={otherC4EntityIds}
                        droppedWeaponIds={otherDroppedWeaponIds}
                        grenadeIds={otherGrenadeIds}
                        plantedC4Position={otherPlantedC4Position}
                        showDroppedWeapons={showDroppedWeapons}
                        showGrenades={showGrenades}
                        showC4={showC4}
                    />
                </Box>
            )}

            <Box sx={{ position: "relative", height: "100%", width: "100%" }}>
                <MapEntitiesView
                    map={currentMap}
                    level={level}
                    idPrefix=""
                    pawnIds={visiblePawnIds}
                    c4Ids={visibleC4EntityIds}
                    droppedWeaponIds={visibleDroppedWeaponIds}
                    grenadeIds={visibleGrenadeIds}
                    plantedC4Position={plantedC4Position}
                    showDroppedWeapons={showDroppedWeapons}
                    showGrenades={showGrenades}
                    showC4={showC4}
                />
            </Box>
        </Box>
    );
});

export const MapPlayerPawn = React.memo((props: { pawnId: number }) => {
    const highlightOwn = useAppSelector((state) => state.radarSettings.showDotOwn);
    const [showEnemies, showTeammates, spottedOnly] = useAppSelector(state => [
        state.radarSettings.showEnemies,
        state.radarSettings.showTeammates,
        state.radarSettings.spottedOnly,
    ], shallowEqual);

    const iconProps = useRadarState(React.useCallback(state => {
        const pawn = state.playerPawns.find(pawn => pawn.pawnEntityId === props.pawnId);
        if (!pawn) {
            return null;
        }

        const localTeam = state.playerPawns.find(pawn => pawn.controllerEntityId === state.localControllerEntityId)?.teamId;
        const isEnemy = localTeam === 2 ? pawn.teamId === 3
            : localTeam === 3 ? pawn.teamId === 2
                : false;
        const player = state.players?.find(player => player.controllerEntityId === pawn.controllerEntityId);

        return {
            pawnId: pawn.pawnEntityId,
            team: pawn.teamId === 3 ? "ct" : "t",
            status: pawn.playerHealth > 0 ? "alive" : "dead",
            isBroadcaster: highlightOwn && pawn.controllerEntityId === state.localControllerEntityId,
            isEnemy,
            name: player?.playerName || pawn.playerName,
            health: pawn.playerHealth,
            weaponSlug: player?.weaponSlug ?? "",
            weaponName: player?.weaponName ?? "",
            isSpotted: pawn.isSpotted ?? true,
            armor: pawn.playerArmor ?? 0,
            hasHelmet: pawn.playerHasHelmet ?? false,
        } satisfies MapIconPawnProps;
    }, [highlightOwn, props.pawnId]));

    if (!iconProps) {
        return null;
    }

    if (iconProps.isEnemy ? !showEnemies : !showTeammates) {
        return null;
    }

    if (spottedOnly && !iconProps.isSpotted) {
        return null;
    }

    return (
        <MapIconPawn {...iconProps} />
    );
});

type MapIconPawnProps = {
    pawnId: number,

    team: "t" | "ct",
    status: "alive" | "dead",

    isBroadcaster: boolean;
    isEnemy: boolean;

    name: string;
    health: number;
    weaponSlug: string;
    weaponName: string;
    isSpotted: boolean;
    armor: number;
    hasHelmet: boolean;
};
export const MapIconPawn = (props: MapIconPawnProps) => {
    const { pawnId, isBroadcaster, team, status, name, health, weaponSlug, weaponName, armor, hasHelmet } = props;
    const mapWidth = useSquareSize();
    const iconSize = useAppSelector((state) => state.radarSettings.iconSize);
    const iconWidth = (mapWidth * iconSize) / 100;

    const [showViewCones, showViewLines, showMapNames, showMapHealth, showMapWeapons, showMapArmor, deadColor] = useAppSelector(state => [
        state.radarSettings.showViewCones,
        state.radarSettings.showViewLines,
        state.radarSettings.showMapNames,
        state.radarSettings.showMapHealth,
        state.radarSettings.showMapWeapons,
        state.radarSettings.showMapArmor,
        state.radarSettings.colorDotDead,
    ], shallowEqual);

    const [stateTintOwn, stateTintCT, stateTintT] = useAppSelector(state => [
        state.radarSettings.colorDotOwn,
        state.radarSettings.colorDotCT,
        state.radarSettings.colorDotT,
    ], shallowEqual);

    const fallbackTint = isBroadcaster
        ? kDefaultTintOwn
        : status === "dead"
            ? kDefaultTintDead
            : (team === "ct" ? kDefaultTintCT : kDefaultTintT);
    const rawTint = isBroadcaster
        ? stateTintOwn
        : status === "dead"
            ? deadColor
            : (team === "ct" ? stateTintCT : stateTintT);
    const tint = normalizeTint(rawTint, fallbackTint);

    let Icon;
    if (status === "dead") {
        Icon = IconPlayerDead;
    } else {
        Icon = IconPlayer;
    }

    const ringSize = iconWidth * 1.6;
    const ringWidth = Math.max(2, iconWidth * 0.1);
    const ringRadius = ringSize / 2 - ringWidth / 2;
    const ringCircumference = 2 * Math.PI * ringRadius;
    const healthPercent = Math.min(100, Math.max(0, health)) / 100;
    const ringColor = healthColor(true, health);
    const coneSize = iconWidth * 3.2;
    const lineLength = iconWidth * 4.5;
    const labelOffset = showMapHealth && status === "alive" ? ringSize / 2 : iconWidth / 2;

    return (
        <>
            {showViewLines && status === "alive" && (
                <Box
                    sx={{
                        position: "absolute",
                        top: `calc(var(--pawn-${pawnId}-top) * ${mapWidth / 100}px - ${lineLength}px)`,
                        left: `calc(var(--pawn-${pawnId}-left) * ${mapWidth / 100}px - 1px)`,
                        width: "2px",
                        height: `${lineLength}px`,

                        transformOrigin: "50% 100%",
                        transform: `rotate(var(--pawn-${pawnId}-rotate))`,
                        background: `linear-gradient(to top, ${tint} 0%, ${tint} 35%, transparent 100%)`,
                        opacity: .5,

                        transition: "transform var(--update-interval) linear",
                        pointerEvents: "none",
                    }}
                />
            )}

            {showViewCones && status === "alive" && (
                <Box
                    sx={{
                        position: "absolute",
                        top: `calc(var(--pawn-${pawnId}-top) * ${mapWidth / 100}px)`,
                        left: `calc(var(--pawn-${pawnId}-left) * ${mapWidth / 100}px)`,
                        width: 0,
                        height: 0,
                        pointerEvents: "none",
                    }}
                >
                    <Box
                        sx={{
                            position: "absolute",
                            left: `-${coneSize / 2}px`,
                            top: `-${coneSize}px`,
                            width: `${coneSize}px`,
                            height: `${coneSize}px`,

                            transformOrigin: "50% 100%",
                            transform: `rotate(var(--pawn-${pawnId}-rotate))`,
                            transition: "transform var(--update-interval) linear",
                            clipPath: "polygon(50% 100%, 0% 0%, 100% 0%)",
                            backgroundColor: tint,
                            opacity: 0.16,
                        }}
                    />
                </Box>
            )}

            {showMapHealth && status === "alive" && (
                <Box
                    component="svg"
                    width={ringSize}
                    height={ringSize}
                    viewBox={`0 0 ${ringSize} ${ringSize}`}
                    sx={{
                        position: "absolute",
                        top: `calc(var(--pawn-${pawnId}-top) * ${mapWidth / 100}px - ${ringSize / 2}px)`,
                        left: `calc(var(--pawn-${pawnId}-left) * ${mapWidth / 100}px - ${ringSize / 2}px)`,
                        overflow: "visible",
                        transform: "rotate(-90deg)",
                        transformOrigin: "center",
                        filter: "drop-shadow(0 0 2px rgba(0, 0, 0, .45))",
                        pointerEvents: "none",
                    }}
                >
                    <circle
                        cx={ringSize / 2}
                        cy={ringSize / 2}
                        r={ringRadius}
                        fill="none"
                        stroke="rgba(255, 255, 255, .22)"
                        strokeWidth={ringWidth}
                    />
                    <circle
                        cx={ringSize / 2}
                        cy={ringSize / 2}
                        r={ringRadius}
                        fill="none"
                        stroke={ringColor}
                        strokeWidth={ringWidth}
                        strokeLinecap="round"
                        strokeDasharray={`${ringCircumference * healthPercent} ${ringCircumference}`}
                    />
                </Box>
            )}

            <Icon
                style={{
                    position: "absolute",

                    top: `calc(var(--pawn-${pawnId}-top) * ${mapWidth / 100}px - ${iconWidth / 2}px)`,
                    left: `calc(var(--pawn-${pawnId}-left) * ${mapWidth / 100}px - ${iconWidth / 2}px)`,
                    rotate: status === "dead"
                        ? "var(--map-counter-rotation, 0deg)"
                        : `var(--pawn-${pawnId}-rotate)`,

                    color: tint,
                    filter: "drop-shadow(-2px -2px 3px rgba(0, 0, 0, .5))",
                }}
                width={iconWidth}
                className={`animated radar-marker team-${team} ${isBroadcaster ? "broadcaster" : ""}`}
            />

            {showMapNames && name && (
                <Box
                    sx={{
                        position: "absolute",
                        top: `calc(var(--pawn-${pawnId}-top) * ${mapWidth / 100}px - ${labelOffset + 16}px)`,
                        left: `calc(var(--pawn-${pawnId}-left) * ${mapWidth / 100}px)`,
                        transform: "translateX(-50%) rotate(var(--map-counter-rotation, 0deg))",
                        transformOrigin: "50% 100%",
                        transition: "transform var(--update-interval) linear",

                        pointerEvents: "none",
                        textAlign: "center",
                        whiteSpace: "nowrap",
                    }}
                >
                    <Typography
                        component="span"
                        sx={{
                            display: "inline-block",
                            px: 0.45,
                            py: 0.1,
                            fontSize: 10,
                            lineHeight: 1.1,
                            fontWeight: 600,
                            color: "#d7f5de",
                            backgroundColor: "rgba(5, 8, 6, .72)",
                        }}
                    >
                        {name}
                    </Typography>
                </Box>
            )}

            {((showMapWeapons && weaponSlug) || (showMapArmor && armor > 0)) && (
                <Box
                    sx={{
                        position: "absolute",
                        top: `calc(var(--pawn-${pawnId}-top) * ${mapWidth / 100}px + ${labelOffset + 2}px)`,
                        left: `calc(var(--pawn-${pawnId}-left) * ${mapWidth / 100}px)`,
                        transform: "translateX(-50%) rotate(var(--map-counter-rotation, 0deg))",
                        transformOrigin: "50% 0%",
                        transition: "transform var(--update-interval) linear",

                        display: "flex",
                        alignItems: "center",
                        gap: .25,
                        px: 0.35,
                        py: 0.1,
                        backgroundColor: "rgba(5, 8, 6, .72)",

                        pointerEvents: "none",
                        opacity: .9,
                    }}
                >
                    {showMapWeapons && weaponSlug && (
                        <>
                            <Box sx={{ width: iconWidth * 0.6, display: "flex", alignItems: "center" }}>
                                <GunIcon slug={weaponSlug} width="100%" />
                            </Box>
                            {weaponName && (
                                <Typography
                                    sx={{
                                        fontSize: 9,
                                        lineHeight: 1,
                                        color: "rgba(255, 255, 255, .9)",
                                        textShadow: "0 1px 2px #000",
                                    }}
                                >
                                    {weaponName}
                                </Typography>
                            )}
                        </>
                    )}
                    {showMapArmor && armor > 0 && (
                        <Box sx={{ display: "flex", alignItems: "center", gap: .2, ml: weaponSlug ? .4 : 0 }}>
                            <AssetIcon icon={getRadarIcon(hasHelmet ? "kevlar_helmet" : "kevlar")} width={9} />
                            <Typography
                                sx={{
                                    fontSize: 9,
                                    lineHeight: 1,
                                    color: "rgba(255, 255, 255, .85)",
                                    textShadow: "0 1px 2px #000",
                                }}
                            >
                                {armor}
                            </Typography>
                        </Box>
                    )}
                </Box>
            )}
        </>
    );
};

const MapC4 = React.memo((props: { entityId: number }) => {
    const { entityId } = props;

    const mapWidth = useSquareSize();
    const iconSize = useAppSelector((state) => state.radarSettings.iconSize);
    const iconWidth = (mapWidth * iconSize) / 100;

    return (
        <Box
            sx={{
                top: `calc(var(--c4-${entityId}-top) * ${mapWidth / 100}px - ${iconWidth / 2}px)`,
                left: `calc(var(--c4-${entityId}-left) * ${mapWidth / 100}px - ${iconWidth / 2}px)`,

                height: `${iconWidth}px`,
                width: `${iconWidth}px`,

                position: "absolute",
                transform: "rotate(var(--map-counter-rotation, 0deg))",
                transformOrigin: "center",
                transition: "transform var(--update-interval) linear",

                backgroundImage: `url("${ImageBomb}")`,
                backgroundPosition: "center",
                backgroundSize: "contain",
            }}
        />
    );
});

const MapIconC4 = (props: { position: [number, number] }) => {
    const [bombX, bombY] = props.position;
    const iconSize = useAppSelector((state) => state.radarSettings.iconSize);
    return (
        <Box
            sx={{
                top: "var(--pos-y)",
                left: "var(--pos-x)",

                height: `${iconSize}%`,
                width: `${iconSize}%`,

                position: "absolute",
                transform: "rotate(var(--map-counter-rotation, 0deg))",
                transformOrigin: "center",
                transition: "transform var(--update-interval) linear",

                backgroundImage: `url("${ImageBomb}")`,
                backgroundPosition: "center",
                backgroundSize: "contain",
            }}
            style={
                {
                    "--pos-x": `${bombX - iconSize / 2}%`,
                    "--pos-y": `${bombY - iconSize / 2}%`,
                } as any
            }
        />
    );
};

const MapDroppedWeapon = React.memo((props: { entityId: number }) => {
    const { entityId } = props;

    const mapWidth = useSquareSize();
    const iconSize = useAppSelector((state) => state.radarSettings.iconSize);
    const iconWidth = (mapWidth * iconSize) / 100;

    const weapon = useRadarState(React.useCallback(
        state => {
            const entry = (state.droppedWeapons ?? []).find(entry => entry.entityId === props.entityId);
            return entry ? { slug: entry.weaponSlug, name: entry.weaponName } : null;
        },
        [props.entityId],
    ));

    if (!weapon) {
        return null;
    }

    return (
        <Box
            title={weapon.name}
            sx={{
                position: "absolute",

                top: `calc(var(--weapon-${entityId}-top, 0) * ${mapWidth / 100}px - ${iconWidth / 2}px)`,
                left: `calc(var(--weapon-${entityId}-left, 0) * ${mapWidth / 100}px - ${iconWidth / 2}px)`,

                height: `${iconWidth}px`,
                width: `${iconWidth}px`,

                display: "flex",
                alignItems: "center",
                justifyContent: "center",

                transform: "rotate(var(--map-counter-rotation, 0deg))",
                transformOrigin: "center",

                transition: "all var(--update-interval) linear",
                filter: "drop-shadow(-1px -1px 2px rgba(0, 0, 0, .6))",
            }}
        >
            <GunIcon slug={weapon.slug} width="100%" />
        </Box>
    );
});

const MapLine = React.memo((props: { start: [number, number], end: [number, number], color: string }) => {
    const mapWidth = useSquareSize();
    if (mapWidth <= 1) {
        return null;
    }

    const scale = mapWidth / 100;
    const x1 = props.start[0] * scale;
    const y1 = props.start[1] * scale;
    const x2 = props.end[0] * scale;
    const y2 = props.end[1] * scale;
    const length = Math.hypot(x2 - x1, y2 - y1);
    if (length < 2) {
        return null;
    }

    const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;

    return (
        <Box
            sx={{
                position: "absolute",
                left: `${x1}px`,
                top: `${y1}px`,
                width: `${length}px`,
                height: 0,

                borderTop: `1px dashed ${props.color}`,
                transformOrigin: "0 0",
                transform: `rotate(${angle}deg)`,
                opacity: .55,

                transition: "all var(--update-interval) linear",
                pointerEvents: "none",
            }}
        />
    );
});

const MapGrenadeLine = React.memo((props: { entityId: number }) => {
    const map = useCurrentMap();
    const show = useAppSelector(state => state.radarSettings.showUtilityLines);

    const line = useRadarState(React.useCallback(state => {
        if (!show || !map) {
            return null;
        }

        const grenade = (state.grenades ?? []).find(entry => entry.entityId === props.entityId);
        const local = state.playerPawns.find(pawn => pawn.controllerEntityId === state.localControllerEntityId);
        if (!grenade || !local) {
            return null;
        }

        if (getMapLevel(map, grenade.position) !== getMapLevel(map, local.position)) {
            return null;
        }

        return {
            color: kGrenadeLineColor[grenade.kind],
            start: getMapPosition(map, local.position),
            end: getMapPosition(map, grenade.position),
        };
    }, [map, props.entityId, show]));

    if (!line) {
        return null;
    }

    return <MapLine start={line.start} end={line.end} color={line.color} />;
});

const MapDroppedUtilityLine = React.memo((props: { entityId: number }) => {
    const map = useCurrentMap();
    const show = useAppSelector(state => state.radarSettings.showUtilityLines);
    const showDropped = useAppSelector(state => state.radarSettings.showDroppedUtilityLines);

    const line = useRadarState(React.useCallback(state => {
        if (!show || !showDropped || !map) {
            return null;
        }

        const entry = (state.droppedWeapons ?? []).find(weapon => weapon.entityId === props.entityId);
        const color = entry ? kDroppedUtilityLineColor.get(entry.weaponSlug) : undefined;
        if (!entry || !color) {
            return null;
        }

        const local = state.playerPawns.find(pawn => pawn.controllerEntityId === state.localControllerEntityId);
        if (!local || getMapLevel(map, entry.position) !== getMapLevel(map, local.position)) {
            return null;
        }

        return {
            color,
            start: getMapPosition(map, local.position),
            end: getMapPosition(map, entry.position),
        };
    }, [map, props.entityId, show, showDropped]));

    if (!line) {
        return null;
    }

    return <MapLine start={line.start} end={line.end} color={line.color} />;
});

const MapGrenadeCircle = React.memo((props: { entityId: number; level: string }) => {
    const info = useRadarState(React.useCallback(state => {
        const entry = (state.grenades ?? []).find(entry => entry.entityId === props.entityId);
        return entry ? { kind: entry.kind, position: entry.position } : null;
    }, [props.entityId]));

    if (!info) {
        return null;
    }

    return (
        <MapGrenadeEffect
            entityId={props.entityId}
            level={props.level}
            kind={info.kind}
            position={info.position}
        />
    );
});

const MapGrenadeEffect = React.memo((props: {
    entityId: number;
    level: string;
    kind: RadarGrenadeKind;
    position: [number, number, number];
}) => {
    const { entityId, kind, position, level } = props;
    const map = useCurrentMap();
    const mapStyle = useAppSelector(state => state.radarSettings.mapStyle);
    const effectMode = useAppSelector(state => state.radarSettings.effectMode);
    const mapWidth = useSquareSize();
    const radiusWorld = kGrenadeRadiusWorld[kind] ?? 48;
    const imageUrl = map ? getMapLevelImage(map, mapStyle, level) : undefined;
    const area = useGrenadeArea({
        imageUrl,
        map,
        level,
        position,
        radiusWorld,
        enabled: effectMode === "map-aware",
    });

    const mapPosition = map ? getMapPosition(map, position) : [50, 50];
    const radiusPercent = map ? getMapRadiusPercent(map, position, radiusWorld) : 0;
    const diameter = Math.max(10, radiusPercent * 2 * mapWidth / 100);
    const left = mapPosition[0] * mapWidth / 100;
    const top = mapPosition[1] * mapWidth / 100;
    const isSmoke = isSmokeEffect(kind);
    const isFire = isFireEffect(kind);

    return (
        <Box
            data-grenade-id={entityId}
            sx={{
                position: "absolute",

                top: `${top}px`,
                left: `${left}px`,
                transform: "translate(-50%, -50%)",

                height: `${diameter}px`,
                width: `${diameter}px`,

                transition: "all var(--update-interval) linear",
                pointerEvents: "none",
            }}
        >
            <Box
                sx={{
                    position: "absolute",
                    inset: 0,
                    ...(area ? {
                        maskImage: `url(${area.maskUrl})`,
                        WebkitMaskImage: `url(${area.maskUrl})`,
                        maskSize: "100% 100%",
                        WebkitMaskSize: "100% 100%",
                        maskRepeat: "no-repeat",
                        WebkitMaskRepeat: "no-repeat",
                    } : {
                        borderRadius: "50%",
                        overflow: "hidden",
                    }),
                }}
            >
                {isSmoke ? (
                    <Box className="radar-smoke" />
                ) : isFire ? (
                    <Box className="radar-fire-spread">
                        <Box className="radar-fire" />
                    </Box>
                ) : kind === "he" ? (
                    <Box className="radar-he-area" />
                ) : kind === "flash" ? (
                    <Box className="radar-flash-area" />
                ) : (
                    <Box className="radar-decoy-area" />
                )}
            </Box>

            {area && (
                <Box
                    sx={{
                        position: "absolute",
                        inset: 0,
                        backgroundImage: `url(${area.borderUrl})`,
                        backgroundSize: "100% 100%",
                        backgroundRepeat: "no-repeat",
                        pointerEvents: "none",
                    }}
                />
            )}
        </Box>
    );
});

type LingeringGrenade = {
    entityId: number;
    kind: RadarGrenadeKind;
    position: [number, number, number];
    expiresAt: number;
};

const kLingeringGrenadeMs = 700;

const MapLingeringGrenades = React.memo((props: { level: string }) => {
    const map = useCurrentMap();
    const [lingering, setLingering] = React.useState<LingeringGrenade[]>([]);
    const previous = React.useRef(new Map<number, RadarGrenade>());

    const current = useRadarState(React.useCallback(state => {
        if (!map) {
            return [];
        }

        return (state.grenades ?? []).filter(entry =>
            (entry.kind === "he" || entry.kind === "flash")
            && getMapLevel(map, entry.position) === props.level
        );
    }, [map, props.level]));

    React.useEffect(() => {
        previous.current = new Map();
        setLingering([]);
    }, [map, props.level]);

    React.useEffect(() => {
        const currentMap = new Map(current.map(entry => [entry.entityId, entry]));
        const now = Date.now();
        const removed: LingeringGrenade[] = [];

        previous.current.forEach((entry, entityId) => {
            if (!currentMap.has(entityId)) {
                removed.push({
                    entityId,
                    kind: entry.kind,
                    position: entry.position,
                    expiresAt: now + kLingeringGrenadeMs,
                });
            }
        });
        previous.current = currentMap;

        setLingering(list => {
            const alive = list.filter(item => item.expiresAt > now);
            if (removed.length === 0 && alive.length === list.length) {
                return list;
            }
            return removed.length > 0 ? [...alive, ...removed] : alive;
        });

        const timer = setTimeout(() => {
            setLingering(list => list.filter(item => item.expiresAt > Date.now()));
        }, kLingeringGrenadeMs + 50);

        return () => clearTimeout(timer);
    }, [current]);

    if (lingering.length === 0) {
        return null;
    }

    return (
        <>
            {lingering.map(entry => (
                <MapGrenadeEffect
                    key={`lingering-${entry.entityId}`}
                    entityId={entry.entityId}
                    level={props.level}
                    kind={entry.kind}
                    position={entry.position}
                />
            ))}
        </>
    );
});

const DisplayStatistics = React.memo((props: { statistics: UpdateStatistics }) => {
    const { statistics } = props;
    const [_renderId, setRenderId] = React.useState(0);

    React.useEffect(() => {
        const updateId = setInterval(() => setRenderId(value => value + 1), 250);
        return () => clearInterval(updateId);
    }, []);

    const history = statistics.getHistory();
    const average = statistics.getAverageInterval();
    const maxTime = history.reduce((max, current) => Math.max(max, current), history[0]);
    return (
        <React.Fragment>
            <Typography variant="caption">update {average.toFixed(0)}ms / {Math.round(1000 / average)} ups</Typography>
            <Typography variant="caption">max {maxTime.toFixed(0)}ms</Typography>
        </React.Fragment>
    )
});
