import { Box, ButtonBase, Typography } from "@mui/material";
import * as React from "react";
import { useAppDispatch, useAppSelector } from "../../../state";
import { updateRadarSettings } from "../../../state/radar-settings";

const clampScale = (value: number): number => {
    return Math.min(4, Math.max(0.1, Math.round(value * 10) / 10));
};

const ZoomButton = React.memo((props: {
    title: string;
    onClick: () => void;
    children: React.ReactNode;
}) => (
    <ButtonBase
        title={props.title}
        onClick={props.onClick}
        sx={{
            minWidth: 22,
            px: 0.6,
            py: 0.2,
            fontSize: 11,
            color: "text.secondary",
            "&:hover": { color: "primary.main", backgroundColor: "rgba(125, 249, 168, .08)" },
        }}
    >
        {props.children}
    </ButtonBase>
));

export const ZoomControl = React.memo(() => {
    const scale = useAppSelector(state => state.radarSettings.mapScale);
    const dispatch = useAppDispatch();

    const setScale = (value: number) => dispatch(updateRadarSettings({ mapScale: clampScale(value) }));

    return (
        <Box
            sx={{
                position: "absolute",
                left: 12,
                bottom: 12,
                zIndex: 3,

                display: "flex",
                alignItems: "center",
                gap: 0.25,
                px: 0.5,
                py: 0.35,

                borderRadius: 0,
                border: "1px solid",
                borderColor: "var(--panel-border)",
                backgroundColor: "var(--panel-bg)",
            }}
        >
            <ZoomButton title="Zoom out" onClick={() => setScale(scale - 0.1)}>-</ZoomButton>
            <Typography
                variant="caption"
                sx={{ minWidth: 36, textAlign: "center", fontVariantNumeric: "tabular-nums" }}
            >
                {scale.toFixed(1)}x
            </Typography>
            <ZoomButton title="Zoom in" onClick={() => setScale(scale + 0.1)}>+</ZoomButton>
            <ZoomButton
                title="Reset zoom and margins"
                onClick={() => dispatch(updateRadarSettings({
                    mapScale: 1,
                    mapMarginLeft: 0,
                    mapMarginRight: 0,
                    mapMarginTop: 0,
                    mapMarginBottom: 0,
                }))}
            >
                [fit]
            </ZoomButton>
        </Box>
    );
});

export default ZoomControl;
