import { createTheme } from "@mui/material";

export const kSettingsPanelWidth = 340;
export const kSettingsPanelLane = kSettingsPanelWidth + 16;

export const kMonoFont = "'JetBrains Mono', ui-monospace, 'Cascadia Mono', 'Cascadia Code', Consolas, 'Courier New', monospace";

export const appTheme = createTheme({
    palette: {
        mode: "dark",
        primary: { main: "#7df9a8", contrastText: "#041008" },
        background: { default: "#050806", paper: "#0a0f0b" },
        divider: "rgba(125, 249, 168, 0.14)",
        text: { primary: "#d7f5de", secondary: "#82988a" },
        error: { main: "#ff6b6b" },
        success: { main: "#7df9a8" },
    },
    shape: { borderRadius: 0 },
    typography: {
        fontFamily: kMonoFont,
        h5: { fontSize: 18, fontWeight: 600, letterSpacing: "0.02em" },
        h6: { fontSize: 14, fontWeight: 600, letterSpacing: "0.02em" },
        subtitle1: { fontSize: 12, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" },
        subtitle2: { fontSize: 10.5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase" },
        body2: { fontSize: 12 },
        caption: { fontSize: 10.5, lineHeight: 1.45 },
    },
    components: {
        MuiCssBaseline: {
            styleOverrides: {
                body: {
                    backgroundColor: "#050806",
                    backgroundImage:
                        "radial-gradient(circle at 50% 0%, rgba(125, 249, 168, .055), transparent 55%)," +
                        "linear-gradient(rgba(125, 249, 168, .025) 1px, transparent 1px)," +
                        "linear-gradient(90deg, rgba(125, 249, 168, .025) 1px, transparent 1px)",
                    backgroundSize: "auto, 32px 32px, 32px 32px",
                    backgroundPosition: "center top, center, center",
                },
                "::selection": { backgroundColor: "rgba(125, 249, 168, .25)" },
                "*:focus-visible": { outline: "1px solid #7df9a8", outlineOffset: "2px" },
                "*": { scrollbarWidth: "thin", scrollbarColor: "rgba(125, 249, 168, .22) transparent" },
                "*::-webkit-scrollbar": { width: 8, height: 8 },
                "*::-webkit-scrollbar-thumb": { backgroundColor: "rgba(125, 249, 168, .2)", borderRadius: 0 },
                "*::-webkit-scrollbar-track": { backgroundColor: "transparent" },
            },
        },
        MuiPaper: { styleOverrides: { root: { backgroundImage: "none", borderRadius: 0 } } },
        MuiButton: {
            defaultProps: { disableElevation: true },
            styleOverrides: {
                root: {
                    textTransform: "none",
                    fontWeight: 600,
                    borderRadius: 0,
                    letterSpacing: "0.02em",
                    fontFamily: kMonoFont,
                },
            },
        },
        MuiIconButton: {
            styleOverrides: {
                root: {
                    borderRadius: 0,
                    color: "#82988a",
                    "&:hover": { color: "#7df9a8", backgroundColor: "rgba(125, 249, 168, .08)" },
                },
            },
        },
        MuiOutlinedInput: {
            styleOverrides: {
                root: { borderRadius: 0, fontFamily: kMonoFont },
                notchedOutline: { borderRadius: 0, borderColor: "rgba(125, 249, 168, .22)" },
            },
        },
        MuiSlider: {
            styleOverrides: {
                root: { height: 2, padding: "12px 0", color: "#7df9a8" },
                rail: { backgroundColor: "rgba(125, 249, 168, .16)", borderRadius: 0 },
                track: { borderRadius: 0, border: "none" },
                thumb: {
                    width: 10,
                    height: 10,
                    borderRadius: 0,
                    "&:hover": { boxShadow: "0 0 0 4px rgba(125, 249, 168, .16)" },
                },
            },
        },
        MuiCheckbox: {
            defaultProps: { size: "small" },
            styleOverrides: { root: { borderRadius: 0, color: "inherit", padding: 2 } },
        },
        MuiSelect: { defaultProps: { size: "small" } },
        MuiMenuItem: {
            styleOverrides: {
                root: {
                    fontSize: 11,
                    fontFamily: kMonoFont,
                    "&.Mui-selected": { backgroundColor: "rgba(125, 249, 168, .14)" },
                },
            },
        },
        MuiTooltip: {
            defaultProps: { arrow: true },
            styleOverrides: {
                tooltip: {
                    borderRadius: 0,
                    backgroundColor: "#0a0f0b",
                    border: "1px solid rgba(125, 249, 168, .24)",
                    color: "#d7f5de",
                    fontFamily: kMonoFont,
                    fontSize: 10,
                },
            },
        },
    },
});

export const kUiTokens = {
    panelBg: "rgba(7, 11, 8, .94)",
    panelBgContrast: "rgba(5, 8, 6, .98)",
    panelBorder: "rgba(125, 249, 168, .16)",
    panelBorderContrast: "rgba(125, 249, 168, .38)",
    live: "#7df9a8",
};
