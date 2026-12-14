import { createTheme } from "@mui/material";

export const kSettingsPanelWidth = 340;
export const kSettingsPanelLane = kSettingsPanelWidth + 16;

export const appTheme = createTheme({
    palette: {
        mode: "dark",
        primary: { main: "#7dd3fc" },
        background: { default: "#08090c", paper: "#12141a" },
        divider: "rgba(255, 255, 255, 0.08)",
        text: { primary: "#e6e8eb", secondary: "#98a0aa" },
        error: { main: "#ff6b6b" },
    },
    shape: { borderRadius: 0 },
    typography: {
        fontFamily: "Roboto, system-ui, -apple-system, 'Segoe UI', sans-serif",
        h5: { fontSize: 20, fontWeight: 600, letterSpacing: "-0.01em" },
        h6: { fontSize: 15, fontWeight: 600 },
        subtitle1: { fontSize: 13, fontWeight: 600 },
        subtitle2: { fontSize: 10.5, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase" },
        body2: { fontSize: 12 },
        caption: { fontSize: 11, lineHeight: 1.35 },
    },
    components: {
        MuiCssBaseline: {
            styleOverrides: {
                body: {
                    backgroundColor: "#08090c",
                    backgroundImage: "radial-gradient(rgba(255,255,255,0.055) 1px, transparent 1px)",
                    backgroundSize: "32px 32px",
                    backgroundPosition: "center",
                },
                "*": { scrollbarWidth: "thin", scrollbarColor: "rgba(255,255,255,.18) transparent" },
                "*::-webkit-scrollbar": { width: 8, height: 8 },
                "*::-webkit-scrollbar-thumb": { backgroundColor: "rgba(255,255,255,.16)", borderRadius: 0 },
                "*::-webkit-scrollbar-track": { backgroundColor: "transparent" },
            },
        },
        MuiPaper: { styleOverrides: { root: { backgroundImage: "none", borderRadius: 0 } } },
        MuiButton: {
            defaultProps: { disableElevation: true },
            styleOverrides: { root: { textTransform: "none", fontWeight: 600, borderRadius: 0, letterSpacing: 0 } },
        },
        MuiIconButton: { styleOverrides: { root: { borderRadius: 0 } } },
        MuiOutlinedInput: {
            styleOverrides: {
                root: { borderRadius: 0 },
                notchedOutline: { borderRadius: 0 },
            },
        },
        MuiSlider: {
            styleOverrides: {
                root: { height: 3, padding: "10px 0" },
                rail: { backgroundColor: "rgba(255,255,255,.14)", borderRadius: 0 },
                thumb: { width: 12, height: 12, borderRadius: 0 },
            },
        },
        MuiCheckbox: { defaultProps: { size: "small" }, styleOverrides: { root: { borderRadius: 0 } } },
        MuiSelect: { defaultProps: { size: "small" } },
        MuiTooltip: { defaultProps: { arrow: true }, styleOverrides: { tooltip: { borderRadius: 0 } } },
    },
});

export const kUiTokens = {
    panelBg: "rgba(16, 18, 23, .78)",
    panelBgContrast: "rgba(8, 9, 12, .94)",
    panelBorder: "rgba(255, 255, 255, .09)",
    panelBorderContrast: "rgba(255, 255, 255, .24)",
    live: "#4ade80",
};
