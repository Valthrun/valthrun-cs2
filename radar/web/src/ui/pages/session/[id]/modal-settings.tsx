import { Close as IconClose, RestartAlt as IconReset } from "@mui/icons-material";
import {
    Box,
    Button,
    Checkbox,
    FormControl,
    IconButton,
    MenuItem,
    Select,
    Slider,
    Typography,
} from "@mui/material";
import { MuiColorInput } from "mui-color-input";
import * as React from "react";
import { useAppDispatch, useAppSelector } from "../../../../state";
import { kDefaultRadarSettings, RadarSettingsState, updateRadarSettings } from "../../../../state/radar-settings";
import { kSettingsPanelWidth } from "../../../theme";
import { useCurrentMap } from "./radar";

export default React.memo(() => {
    const open = useAppSelector(state => state.radarSettings.dialogOpen);
    const highContrast = useAppSelector(state => state.radarSettings.highContrast);
    const dispatch = useAppDispatch();

    React.useEffect(() => {
        if (!open) {
            return;
        }

        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                dispatch(updateRadarSettings({ dialogOpen: false }));
            }
        };

        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, dispatch]);

    if (!open) {
        return null;
    }

    return (
        <Box
            sx={{
                position: "fixed",
                top: 66,
                right: 12,
                bottom: 12,
                width: kSettingsPanelWidth,
                zIndex: 20,

                display: "flex",
                flexDirection: "column",

                borderRadius: 0,
                border: "1px solid",
                borderColor: highContrast ? "rgba(255, 255, 255, .24)" : "rgba(255, 255, 255, .09)",
                backgroundColor: highContrast ? "rgba(8, 9, 12, .94)" : "rgba(16, 18, 23, .78)",
                backdropFilter: "blur(16px)",
                boxShadow: "0 18px 48px rgba(0, 0, 0, .5)",
                overflow: "hidden",

                "@media (max-width: 720px)": {
                    left: 12,
                    width: "auto",
                },
            }}
        >
            <Box sx={{ display: "flex", alignItems: "center", px: 1.5, py: 1, borderBottom: "1px solid", borderColor: "divider" }}>
                <Typography variant="subtitle1">Settings</Typography>
                <IconButton
                    size="small"
                    sx={{ ml: "auto" }}
                    onClick={() => dispatch(updateRadarSettings({ dialogOpen: false }))}
                >
                    <IconClose fontSize="inherit" />
                </IconButton>
            </Box>

            <Box sx={{ flex: 1, overflowY: "auto", px: 1.5, py: 1, display: "flex", flexDirection: "column", gap: 1.5 }}>
                <Section title="Layers">
                    <ToggleGrid>
                        <Toggle target="showEnemies" label="Enemies" />
                        <Toggle target="showTeammates" label="Teammates" />
                        <Toggle target="showViewCones" label="View cones" />
                        <Toggle target="showViewLines" label="View lines" />
                        <Toggle target="showMapNames" label="Names" />
                        <Toggle target="showMapHealth" label="Health" />
                        <Toggle target="showMapArmor" label="Armor" />
                        <Toggle target="showMapWeapons" label="Weapons" />
                        <Toggle target="spottedOnly" label="Spotted only" />
                        <Toggle target="showGrenades" label="Grenades" />
                        <Toggle target="showDroppedWeapons" label="Dropped equipment" />
                        <Toggle target="showC4" label="C4" />
                    </ToggleGrid>
                </Section>

                <Section title="Display">
                    <SelectRow
                        target="density"
                        label="Density"
                        options={[
                            { value: "compact", label: "Compact" },
                            { value: "comfortable", label: "Comfortable" },
                        ]}
                    />
                    <Range target="iconSize" label="Icon size" min={0.1} max={5} step={0.1} format={value => value.toFixed(1)} />
                    <ToggleGrid>
                        <Toggle target="highContrast" label="High contrast" />
                        <Toggle target="reduceMotion" label="Reduce motion" />
                    </ToggleGrid>
                </Section>

                <Section title="Map">
                    <MapStyleSelector />
                    <Range target="mapScale" label="Scale" min={0.1} max={4} step={0.1} format={value => `${value.toFixed(1)}×`} />
                </Section>

                <Section title="Camera">
                    <Toggle
                        target="centerOnLocal"
                        label="Center on local player"
                        extraOnEnable={{ rotateWithLocal: true }}
                    />
                    <Toggle target="rotateWithLocal" label="Rotate with local player" />
                    <Typography variant="caption" sx={{ color: "text.secondary", fontSize: 10 }}>
                        Center keeps the broadcaster in the middle and enables Rotate; turn Rotate off for a north-up view.
                        Zoom in above 1× for a follow view.
                    </Typography>
                </Section>

                <Section title="Effects">
                    <SelectRow
                        target="effectMode"
                        label="Utility areas"
                        options={[
                            { value: "map-aware", label: "Map-aware" },
                            { value: "fast", label: "Fast circles" },
                        ]}
                    />
                    <ToggleGrid>
                        <Toggle target="showUtilityLines" label="Utility lines" />
                        <Toggle target="showDroppedUtilityLines" label="Dropped lines" />
                    </ToggleGrid>
                    <Typography variant="caption" sx={{ color: "text.secondary", fontSize: 10 }}>
                        Map-aware areas need compatible map drawings; other styles fall back to circles.
                    </Typography>
                    <EffectLegend />
                </Section>

                <Section title="Colors">
                    <ToggleGrid>
                        <Toggle target="showDotOwn" label="Highlight local" />
                    </ToggleGrid>
                    <ColorRow target="colorDotOwn" label="Local" />
                    <ColorRow target="colorDotCT" label="Teammates / CT" />
                    <ColorRow target="colorDotT" label="Enemies / T" />
                    <ColorRow target="colorDotDead" label="Dead players" />
                </Section>

                <Section title="Bomb">
                    <ToggleGrid>
                        <Toggle target="displayBombDetails" label="Bomb details" />
                    </ToggleGrid>
                    <Range
                        target="bombDetailsOpacity"
                        label="Opacity"
                        min={0.1}
                        max={1}
                        step={0.1}
                        format={value => `${Math.round(value * 100)}%`}
                    />
                </Section>

                <Section title="Page">
                    <ToggleGrid>
                        <Toggle target="hideMapTitle" label="Hide map name" />
                        <Toggle target="displayStatistics" label="Statistics" />
                        <Toggle target="disablePadding" label="Disable padding" />
                        <Toggle target="showPlayerList" label="Player list" />
                    </ToggleGrid>
                </Section>

                <Section title="Levels">
                    <ToggleGrid>
                        <Toggle target="showAllLayers" label="All levels" />
                        <Toggle target="showLevelOverlap" label="Level overlap" />
                    </ToggleGrid>
                    <Range
                        target="levelOverlapOpacity"
                        label="Overlap opacity"
                        min={0.05}
                        max={1}
                        step={0.05}
                        format={value => `${Math.round(value * 100)}%`}
                    />
                </Section>

                <Section title="Margins">
                    <Range target="mapMarginLeft" label="Left" min={-100} max={100} step={1} />
                    <Range target="mapMarginRight" label="Right" min={-100} max={100} step={1} />
                    <Range target="mapMarginTop" label="Top" min={-100} max={100} step={1} />
                    <Range target="mapMarginBottom" label="Bottom" min={-100} max={100} step={1} />
                </Section>
            </Box>

            <Box sx={{ p: 1.5, borderTop: "1px solid", borderColor: "divider" }}>
                <Button
                    fullWidth
                    size="small"
                    variant="outlined"
                    startIcon={<IconReset />}
                    onClick={() => dispatch(updateRadarSettings({ ...kDefaultRadarSettings, dialogOpen: true }))}
                >
                    Reset settings
                </Button>
            </Box>
        </Box>
    );
});

const Section = React.memo((props: { title: string; children: React.ReactNode }) => {
    return (
        <Box sx={{ display: "flex", flexDirection: "column", flexShrink: 0, gap: .25 }}>
            <Typography variant="subtitle2" sx={{ color: "text.secondary", mb: .25 }}>
                {props.title}
            </Typography>
            {props.children}
        </Box>
    );
});

const ToggleGrid = React.memo((props: { children: React.ReactNode }) => {
    return (
        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: .5 }}>
            {props.children}
        </Box>
    );
});

type KeysMatching<T extends object, V> = {
    [K in keyof T]-?: T[K] extends V ? K : never
}[keyof T];

const kUncheckedBox = (
    <Box sx={{ width: 14, height: 14, border: "1.5px solid rgba(255, 255, 255, .3)", borderRadius: 0 }} />
);

const kCheckedBox = (
    <Box
        sx={{
            width: 14,
            height: 14,
            border: "1.5px solid #7dd3fc",
            backgroundColor: "#7dd3fc",
            borderRadius: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
        }}
    >
        <Box
            sx={{
                width: 6,
                height: 3,
                borderLeft: "2px solid #0b0c10",
                borderBottom: "2px solid #0b0c10",
                borderRadius: 0,
                transform: "rotate(-45deg) translateY(-1px)",
            }}
        />
    </Box>
);

const kUtilityLegend = [
    { label: "Smoke", color: "#cfd6e2" },
    { label: "Fire", color: "#ff5a00" },
    { label: "HE", color: "#ffd500" },
    { label: "Flash", color: "#8fd8ff" },
    { label: "Decoy", color: "#b0b4bc" },
];

const EffectLegend = React.memo(() => {
    return (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, pt: .5 }}>
            {kUtilityLegend.map(entry => (
                <Box key={entry.label} sx={{ display: "flex", alignItems: "center", gap: .4 }}>
                    <Box
                        sx={{
                            width: 8,
                            height: 8,
                            borderRadius: 0,
                            backgroundColor: entry.color,
                            boxShadow: `0 0 6px ${entry.color}55`,
                        }}
                    />
                    <Typography variant="caption" sx={{ color: "text.secondary", fontSize: 10 }}>
                        {entry.label}
                    </Typography>
                </Box>
            ))}
        </Box>
    );
});

const Toggle = React.memo((props: {
    target: KeysMatching<RadarSettingsState, boolean>;
    label: string;

    extraOnEnable?: Partial<RadarSettingsState>;
}) => {
    const value = useAppSelector(state => state.radarSettings[props.target]);
    const dispatch = useAppDispatch();

    const update = (checked: boolean) => {
        const next: Partial<RadarSettingsState> = { [props.target]: checked };
        if (checked && props.extraOnEnable) {
            Object.assign(next, props.extraOnEnable);
        }
        dispatch(updateRadarSettings(next));
    };

    return (
        <Box
            component="label"
            sx={{
                display: "flex",
                alignItems: "center",
                gap: .5,
                minHeight: 30,
                px: .5,
                borderRadius: 0,
                cursor: "pointer",
                "&:hover": { backgroundColor: "rgba(255, 255, 255, .04)" },
            }}
        >
            <Checkbox
                checked={value}
                onChange={(_event, checked) => update(checked)}
                icon={kUncheckedBox}
                checkedIcon={kCheckedBox}
                sx={{ p: .25 }}
            />
            <Typography variant="caption" noWrap>{props.label}</Typography>
        </Box>
    );
});

const SelectRow = React.memo((props: {
    target: "density" | "effectMode";
    label: string;
    options: { value: string, label: string }[];
}) => {
    const value = useAppSelector(state => state.radarSettings[props.target]);
    const dispatch = useAppDispatch();

    return (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: .5 }}>
            <Typography variant="caption" sx={{ color: "text.secondary", flex: 1 }}>
                {props.label}
            </Typography>
            <FormControl size="small">
                <Select
                    value={value}
                    onChange={event => dispatch(updateRadarSettings({ [props.target]: event.target.value } as Partial<RadarSettingsState>))}
                    sx={{ minWidth: 130, fontSize: 12 }}
                >
                    {props.options.map(option => (
                        <MenuItem key={option.value} value={option.value} sx={{ fontSize: 12 }}>
                            {option.label}
                        </MenuItem>
                    ))}
                </Select>
            </FormControl>
        </Box>
    );
});

const Range = React.memo((props: {
    target: KeysMatching<RadarSettingsState, number>;
    label: string;
    min: number;
    max: number;
    step: number;
    format?: (value: number) => string;
}) => {
    const value = useAppSelector(state => state.radarSettings[props.target]);
    const dispatch = useAppDispatch();

    return (
        <Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <Typography variant="caption" sx={{ color: "text.secondary" }}>{props.label}</Typography>
                <Typography variant="caption">{props.format ? props.format(value) : value}</Typography>
            </Box>
            <Slider
                min={props.min}
                max={props.max}
                step={props.step}
                value={value}
                onChange={(_event, next) => dispatch(updateRadarSettings({ [props.target]: next }))}
                size="small"
            />
        </Box>
    );
});

const ColorRow = React.memo((props: {
    target: "colorDotCT" | "colorDotT" | "colorDotOwn" | "colorDotDead";
    label: string;
}) => {
    const value = useAppSelector(state => state.radarSettings[props.target]);
    const dispatch = useAppDispatch();

    return (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, minHeight: 34 }}>
            <Typography variant="caption" sx={{ color: "text.secondary", flex: 1 }}>
                {props.label}
            </Typography>
            <MuiColorInput
                size="small"
                format="hex"
                value={value}
                onChange={next => dispatch(updateRadarSettings({ [props.target]: next }))}
                sx={{ width: 140, "& input": { fontSize: 11 }, "& button": { borderRadius: 0 } }}
            />
            <IconButton
                size="small"
                title="Reset value"
                onClick={() => dispatch(updateRadarSettings({ [props.target]: kDefaultRadarSettings[props.target] }))}
            >
                <IconReset fontSize="inherit" />
            </IconButton>
        </Box>
    );
});

const MapStyleSelector = React.memo(() => {
    const map = useCurrentMap();
    const value = useAppSelector(state => state.radarSettings.mapStyle);
    const dispatch = useAppDispatch();

    const styles = map?.mapStyles ?? [];
    const selected = styles.find(style => style.name === value)?.name
        ?? styles[0]?.name
        ?? "";

    return (
        <Box sx={{ display: "flex", flexDirection: "column", gap: .5 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Typography variant="caption" sx={{ color: "text.secondary", flex: 1 }}>
                    Style
                </Typography>
                <FormControl size="small">
                    <Select
                        value={selected}
                        disabled={styles.length === 0}
                        onChange={event => dispatch(updateRadarSettings({ mapStyle: event.target.value }))}
                        sx={{ minWidth: 130, fontSize: 12 }}
                    >
                        {styles.map(style => (
                            <MenuItem key={style.name} value={style.name} sx={{ fontSize: 12 }}>
                                {styleLabel(style.name)}
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>
            </Box>
        </Box>
    );
});

const styleLabel = (name: string): string => {
    return name === "SimpleRadar" ? "Simple Radar" : name;
};
