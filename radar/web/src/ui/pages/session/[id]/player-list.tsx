import { Box, Typography } from "@mui/material";
import * as React from "react";
import { RadarPlayer, RadarPlayerItem } from "../../../../backend/definitions";
import { useAppSelector } from "../../../../state";
import { kDefaultTintCT, kDefaultTintT, normalizeTint } from "../../../../state/tint";
import { AssetIcon, getGunIcon, getRadarIcon, IconValue } from "../../../utils/assets";
import { buildItemLanes, clampHealth, formatMoney, healthColor, ItemLanes } from "./player-view-model";
import { useRadarState } from "./use-radar-state";

export const kPlayerListLaneWidth = 232;

const kPlayerListPanelWidth = 220;

export const PlayerList = React.memo(() => {
    const showPlayerList = useAppSelector(state => state.radarSettings.showPlayerList);
    const settingsOpen = useAppSelector(state => state.radarSettings.dialogOpen);
    const players = useRadarState(React.useCallback(state => state.players ?? [], []));

    if (!showPlayerList || settingsOpen || players.length === 0) {
        return null;
    }

    return (
        <React.Fragment>
            <TeamList teamId={2} players={players.filter(player => player.teamId === 2)} />
            <TeamList teamId={3} players={players.filter(player => player.teamId === 3)} />
        </React.Fragment>
    );
});

const TeamList = React.memo((props: { teamId: number, players: RadarPlayer[] }) => {
    const { teamId, players } = props;
    const isCt = teamId === 3;
    const fallbackColor = isCt ? kDefaultTintCT : kDefaultTintT;
    const rawColor = useAppSelector(state => isCt ? state.radarSettings.colorDotCT : state.radarSettings.colorDotT);
    const color = normalizeTint(rawColor, fallbackColor);

    if (players.length === 0) {
        return null;
    }

    return (
        <Box
            sx={{
                position: "absolute",
                top: "50%",
                transform: "translateY(-50%)",
                zIndex: 2,

                ...(isCt ? { right: 0 } : { left: 0 }),

                display: "flex",
                flexDirection: "column",

                width: `${kPlayerListPanelWidth}px`,
                maxHeight: "calc(100% - 32px)",

                borderRadius: 0,
                border: "1px solid",
                borderColor: "var(--panel-border)",
                ...(isCt ? { borderRight: `2px solid ${color}` } : { borderLeft: `2px solid ${color}` }),
                backgroundColor: "var(--panel-bg)",
                backdropFilter: "blur(12px)",
                boxShadow: "0 12px 32px rgba(0, 0, 0, .35)",
                overflow: "hidden auto",
            }}
        >
            <Typography
                variant="subtitle2"
                sx={{
                    color,
                    px: 1.25,
                    py: .75,
                    textAlign: isCt ? "right" : "left",
                    borderBottom: "1px solid",
                    borderColor: "divider",
                }}
            >
                {isCt ? `CT · ${players.length}` : `T · ${players.length}`}
            </Typography>
            {players.map(player => (
                <PlayerRow
                    key={player.controllerEntityId}
                    player={player}
                    color={color}
                    isCt={isCt}
                />
            ))}
        </Box>
    );
});

const PlayerRow = React.memo((props: {
    player: RadarPlayer,
    color: string,
    isCt: boolean,
}) => {
    const { player, color, isCt } = props;
    const { playerName, playerHealth, isAlive } = player;
    const comfortable = useAppSelector(state => state.radarSettings.density === "comfortable");

    const lanes = React.useMemo(() => buildItemLanes(player.items ?? []), [player.items]);
    const money = formatMoney(player.money);
    const hasItems = lanes.primary !== null || lanes.secondary !== null || lanes.knife !== null || lanes.utility.length > 0;

    return (
        <Box
            sx={{
                display: "flex",
                flexDirection: "column",
                gap: "0.15em",

                px: 1.25,
                py: comfortable ? "0.6em" : "0.35em",

                opacity: isAlive ? 1 : 0.45,
                borderBottom: "1px solid rgba(255, 255, 255, .06)",
                "&:last-child": { borderBottom: "none" },
            }}
        >
            <NameMoneyLine playerName={playerName} money={money} isCt={isCt} />
            <HealthBar health={playerHealth} isAlive={isAlive} isCt={isCt} />
            {hasItems && <ItemRow lanes={lanes} color={color} isCt={isCt} />}
        </Box>
    );
});

const NameMoneyLine = React.memo((props: { playerName: string, money: string | null, isCt: boolean }) => {
    const { playerName, money, isCt } = props;

    return (
        <Box
            sx={{
                display: "flex",
                flexDirection: isCt ? "row-reverse" : "row",
                alignItems: "baseline",
                gap: "0.5em",
            }}
        >
            <Typography
                variant="caption"
                sx={{
                    flex: 1,
                    minWidth: 0,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    textAlign: isCt ? "right" : "left",
                    fontWeight: "bold",
                }}
            >
                {playerName}
            </Typography>
            {money !== null && (
                <Typography
                    variant="caption"
                    sx={{ fontWeight: "bold", color: "#7ee787", whiteSpace: "nowrap" }}
                >
                    {money}
                </Typography>
            )}
        </Box>
    );
});

const HealthBar = React.memo((props: { health: number, isAlive: boolean, isCt: boolean }) => {
    const { health, isAlive, isCt } = props;
    const color = healthColor(isAlive, health);
    const percent = clampHealth(health);

    return (
        <Box
            sx={{
                display: "flex",
                flexDirection: isCt ? "row-reverse" : "row",
                alignItems: "center",
                gap: "0.5em",
            }}
        >
            <Box
                sx={{
                    flex: 1,
                    height: "3px",
                    borderRadius: 0,
                    backgroundColor: "rgba(255, 255, 255, .14)",
                    overflow: "hidden",
                    transform: isCt ? "scaleX(-1)" : undefined,
                }}
            >
                <Box
                    sx={{
                        width: `${percent}%`,
                        height: "100%",
                        backgroundColor: color,
                        transition: "width var(--update-interval) linear",
                    }}
                />
            </Box>
            <Typography
                variant="caption"
                sx={{ color, fontWeight: "bold", minWidth: "2em", textAlign: "center" }}
            >
                {health}
            </Typography>
        </Box>
    );
});

const ItemRow = React.memo((props: { lanes: ItemLanes, color: string, isCt: boolean }) => {
    const { lanes, color, isCt } = props;

    return (
        <Box
            sx={{
                display: "flex",
                flexDirection: isCt ? "row-reverse" : "row",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "0.15em",
            }}
        >
            <SlotIcon item={lanes.primary} color={color} />
            <SlotIcon item={lanes.secondary} color={color} />
            <SlotIcon item={lanes.knife} color={color} />
            {lanes.utility.map(item => (
                <ItemIcon key={item.slug} item={item} color={color} />
            ))}
        </Box>
    );
});

const SlotIcon = React.memo((props: { item: RadarPlayerItem | null, color: string }) => {
    if (!props.item) {
        return (
            <Box
                sx={{
                    width: "1.5em",
                    height: "1.5em",
                    borderRadius: 0,
                    border: "1px dashed rgba(255, 255, 255, .18)",
                }}
            />
        );
    }

    return <ItemIcon item={props.item} color={props.color} />;
});

const ItemIcon = React.memo((props: { item: RadarPlayerItem, color: string }) => {
    const slug = props.item.slug ?? "";

    const icon = slug ? getGunIcon(slug) ?? getRadarIcon(slug) : null;
    if (!icon) {
        return null;
    }

    return <ItemIconContent item={props.item} icon={icon} color={props.color} />;
});

const ItemIconContent = React.memo((props: { item: RadarPlayerItem, icon: IconValue, color: string }) => {
    const { item, icon, color } = props;
    const active = item.active ?? false;

    return (
        <Box
            title={item.name ?? item.slug ?? ""}
            sx={{
                position: "relative",

                width: "1.5em",
                height: "1.5em",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",

                borderRadius: 0,
                backgroundColor: active ? "rgba(255, 255, 255, .14)" : "transparent",
                outline: active ? `1.5px solid ${color}` : "none",
            }}
        >
            <AssetIcon icon={icon} width="1.2em" />
            <ItemCountBadge count={item.count ?? 1} />
        </Box>
    );
});

const ItemCountBadge = React.memo((props: { count: number }) => {
    if (props.count <= 1) {
        return null;
    }

    return (
        <Typography
            sx={{
                position: "absolute",
                right: -1,
                bottom: -3,
                fontSize: "0.55rem",
                lineHeight: 1,
                fontWeight: "bold",
                color: "#fff",
                textShadow: "0 0 2px #000",
            }}
        >
            {props.count}
        </Typography>
    );
});
