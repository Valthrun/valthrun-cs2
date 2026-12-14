import { Box, ButtonBase, Typography } from "@mui/material";
import * as React from "react";
import Logo from "../../../assets/radarctlogo.svg";
import { useAppDispatch, useAppSelector } from "../../../state";
import { updateRadarSettings } from "../../../state/radar-settings";
import { kUiTokens } from "../../theme";
import { useCurrentMap } from "../../pages/session/[id]/radar";
import { useRadarState } from "../../pages/session/[id]/use-radar-state";

export const SessionHeader = React.memo(() => {
    const dispatch = useAppDispatch();
    const hideMapTitle = useAppSelector(state => state.radarSettings.hideMapTitle);
    const showPlayerList = useAppSelector(state => state.radarSettings.showPlayerList);
    const settingsOpen = useAppSelector(state => state.radarSettings.dialogOpen);
    const worldName = useRadarState(React.useCallback(state => state.worldName, []));
    const playerCount = useRadarState(React.useCallback(state => state.players?.length ?? 0, []));
    const currentMap = useCurrentMap();

    const mapLabel = currentMap?.displayName ?? (worldName.includes("empty") ? "no map" : worldName);

    return (
        <Box
            component="header"
            sx={{
                height: 40,
                flexShrink: 0,
                zIndex: 5,

                display: "flex",
                alignItems: "center",
                gap: 1.25,
                px: 1.5,

                borderBottom: "1px solid",
                borderColor: "divider",
                backgroundColor: "#070b08",
            }}
        >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Logo width={18} height={18} />
                <Typography sx={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".06em", color: "primary.main" }}>
                    valthrun
                    <Box component="span" sx={{ color: "text.secondary" }}>::radar</Box>
                </Typography>
            </Box>

            {!hideMapTitle && (
                <Typography
                    sx={{
                        display: { xs: "none", sm: "block" },
                        fontSize: 10.5,
                        color: "text.secondary",
                        whiteSpace: "nowrap",
                    }}
                >
                    [ {mapLabel} ]
                </Typography>
            )}

            <Box sx={{ flex: 1 }} />

            <Box sx={{ display: "flex", alignItems: "center", gap: 0.25 }}>
                <Box
                    component="span"
                    sx={{
                        color: kUiTokens.live,
                        fontSize: 10.5,
                        mr: 0.75,
                        "&::before": {
                            content: '"● "',
                            textShadow: `0 0 6px ${kUiTokens.live}`,
                        },
                    }}
                >
                    live
                </Box>

                <HeaderTab
                    active={showPlayerList && !settingsOpen}
                    onClick={() => settingsOpen
                        ? dispatch(updateRadarSettings({ dialogOpen: false, showPlayerList: true }))
                        : dispatch(updateRadarSettings({ showPlayerList: !showPlayerList }))}
                >
                    players {playerCount}
                </HeaderTab>

                <HeaderTab
                    active={settingsOpen}
                    onClick={() => dispatch(updateRadarSettings({ dialogOpen: !settingsOpen }))}
                >
                    settings
                </HeaderTab>
            </Box>
        </Box>
    );
});

const HeaderTab = React.memo((props: {
    active: boolean;
    onClick: () => void;
    children: React.ReactNode;
}) => {
    return (
        <ButtonBase
            onClick={props.onClick}
            sx={{
                px: 0.75,
                py: 0.5,
                borderRadius: 0,
                fontFamily: "inherit",
                fontSize: 10.5,
                color: props.active ? "primary.main" : "text.secondary",
                "&:hover": { color: "primary.main" },
                "&::before": { content: '"["', mr: 0.4, opacity: props.active ? 1 : 0.5 },
                "&::after": { content: '"]"', ml: 0.4, opacity: props.active ? 1 : 0.5 },
            }}
        >
            {props.children}
        </ButtonBase>
    );
});
