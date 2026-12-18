import { Add, CenterFocusStrong, Remove } from "@mui/icons-material";
import { Box, Button, IconButton, Typography } from "@mui/material";
import * as React from "react";
import { useAppDispatch, useAppSelector } from "../../../state";
import { updateRadarSettings } from "../../../state/radar-settings";

const clampScale = (value: number): number => {
    return Math.min(4, Math.max(0.1, Math.round(value * 10) / 10));
};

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
                gap: .25,
                p: .4,
                pl: .75,
                pr: .4,

                borderRadius: 0,
                border: "1px solid",
                borderColor: "var(--panel-border)",
                backgroundColor: "var(--panel-bg)",
                backdropFilter: "blur(10px)",
                boxShadow: "0 8px 24px rgba(0, 0, 0, .35)",
            }}
        >
            <IconButton size="small" title="Zoom out" onClick={() => setScale(scale - 0.1)}>
                <Remove fontSize="inherit" />
            </IconButton>
            <Typography
                variant="caption"
                sx={{ minWidth: 34, textAlign: "center", fontVariantNumeric: "tabular-nums" }}
            >
                {scale.toFixed(1)}×
            </Typography>
            <IconButton size="small" title="Zoom in" onClick={() => setScale(scale + 0.1)}>
                <Add fontSize="inherit" />
            </IconButton>
            <Button
                size="small"
                startIcon={<CenterFocusStrong fontSize="inherit" />}
                onClick={() => dispatch(updateRadarSettings({
                    mapScale: 1,
                    mapMarginLeft: 0,
                    mapMarginRight: 0,
                    mapMarginTop: 0,
                    mapMarginBottom: 0,
                }))}
                sx={{ minWidth: 0, px: .9, fontSize: 11 }}
            >
                Fit
            </Button>
        </Box>
    );
});

export default ZoomControl;
