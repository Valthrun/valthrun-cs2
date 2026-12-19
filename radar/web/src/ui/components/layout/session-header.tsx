import { Settings as IconSettings } from "@mui/icons-material";
import { Box, ButtonBase, Divider, Typography } from "@mui/material";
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

    const mapLabel = currentMap?.displayName ?? (worldName.includes("empty") ? "No map" : worldName);

    return (
        <Box
            component="header"
            sx={{
                height: 54,
                flexShrink: 0,
                zIndex: 5,

                display: "flex",
                alignItems: "center",
                gap: 1.5,
                px: 2,

                borderBottom: "1px solid",
                borderColor: "divider",
                backgroundColor: "rgba(10, 11, 15, .72)",
                backdropFilter: "blur(14px)",
            }}
        >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Logo width={22} height={22} />
                <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: ".1em" }}>
                    VALTHRUN
                    <Box component="span" sx={{ color: "text.secondary", ml: .75 }}>RADAR</Box>
                </Typography>
            </Box>

            {!hideMapTitle && (
                <Box
                    sx={{
                        display: { xs: "none", sm: "block" },
                        ml: .5,
                        px: 1.1,
                        py: .35,
                        borderRadius: 0,
                        border: "1px solid",
                        borderColor: "divider",
                        color: "text.secondary",
                        fontSize: 10.5,
                        fontWeight: 700,
                        letterSpacing: ".08em",
                        textTransform: "uppercase",
                        whiteSpace: "nowrap",
                    }}
                >
                    {mapLabel}
                </Box>
            )}

            <Box sx={{ flex: 1 }} />

            <Box
                sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: .25,
                    p: .35,
                    borderRadius: 0,
                    border: "1px solid",
                    borderColor: "divider",
                    backgroundColor: "rgba(255, 255, 255, .035)",
                }}
            >
                <Box sx={{ display: "flex", alignItems: "center", gap: .6, pl: 1, pr: .75 }}>
                    <Box
                        sx={{
                            width: 6,
                            height: 6,
                            borderRadius: 0,
                            backgroundColor: kUiTokens.live,
                            boxShadow: `0 0 8px ${kUiTokens.live}`,
                        }}
                    />
                    <Typography variant="caption" sx={{ color: "text.secondary", fontSize: 10.5 }}>
                        Live
                    </Typography>
                </Box>

                <Divider orientation="vertical" flexItem sx={{ my: .5 }} />

                <HeaderTab
                    active={showPlayerList && !settingsOpen}
                    onClick={() => settingsOpen
                        ? dispatch(updateRadarSettings({ dialogOpen: false, showPlayerList: true }))
                        : dispatch(updateRadarSettings({ showPlayerList: !showPlayerList }))}
                >
                    Players <Box component="span" sx={{ color: "text.secondary", ml: .4 }}>{playerCount}</Box>
                </HeaderTab>

                <HeaderTab
                    active={settingsOpen}
                    onClick={() => dispatch(updateRadarSettings({ dialogOpen: !settingsOpen }))}
                >
                    <IconSettings sx={{ fontSize: 14 }} />
                    Settings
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
                display: "flex",
                alignItems: "center",
                gap: .5,
                px: 1.1,
                py: .6,
                borderRadius: 0,

                fontSize: 11,
                fontWeight: 600,
                color: props.active ? "text.primary" : "text.secondary",
                backgroundColor: props.active ? "rgba(255, 255, 255, .10)" : "transparent",
                transition: "background-color 120ms ease, color 120ms ease",
                "&:hover": { backgroundColor: "rgba(255, 255, 255, .07)" },
            }}
        >
            {props.children}
        </ButtonBase>
    );
});
