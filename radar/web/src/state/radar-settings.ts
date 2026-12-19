import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { persistReducer } from "redux-persist";
import { kReduxPersistLocalStorage } from "./storage";
import { kDefaultTintCT, kDefaultTintDead, kDefaultTintOwn, kDefaultTintT } from "./tint";

export type RadarSettingsState = {
    dialogOpen: boolean;

    displayStatistics: boolean,

    iconSize: number,
    displayBombDetails: boolean,
    bombDetailsOpacity: number,
    showAllLayers: boolean,

    mapStyle: string,
    mapScale: number,
    mapMarginLeft: number,
    mapMarginRight: number,
    mapMarginTop: number,
    mapMarginBottom: number,

    colorDotCT: string;
    colorDotT: string;
    colorDotOwn: string;
    showDotOwn: boolean;

    disablePadding: boolean;
    hideMapTitle: boolean;

    showLevelOverlap: boolean;
    levelOverlapOpacity: number;

    centerOnLocal: boolean;

    rotateWithLocal: boolean;

    showPlayerList: boolean;
    showDroppedWeapons: boolean;
    showGrenades: boolean;
    showC4: boolean;

    showEnemies: boolean;
    showTeammates: boolean;
    showViewCones: boolean;
    showViewLines: boolean;
    showUtilityLines: boolean;
    showDroppedUtilityLines: boolean;
    showMapNames: boolean;
    showMapHealth: boolean;
    showMapWeapons: boolean;
    showMapArmor: boolean;
    spottedOnly: boolean;

    effectMode: "map-aware" | "fast";

    colorDotDead: string;

    density: "compact" | "comfortable";
    highContrast: boolean;
    reduceMotion: boolean;
};

export const kDefaultRadarSettings: RadarSettingsState = {
    dialogOpen: false,
    iconSize: 3.0,
    displayBombDetails: true,
    bombDetailsOpacity: 1.0,
    showAllLayers: true,

    displayStatistics: false,

    mapStyle: "Official",
    mapScale: 1,

    mapMarginTop: 0,
    mapMarginLeft: 0,
    mapMarginRight: 0,
    mapMarginBottom: 0,

    colorDotCT: kDefaultTintCT,
    colorDotT: kDefaultTintT,
    colorDotOwn: kDefaultTintOwn,

    showDotOwn: true,
    disablePadding: false,
    hideMapTitle: false,

    showLevelOverlap: false,
    levelOverlapOpacity: 0.3,

    centerOnLocal: false,
    rotateWithLocal: false,

    showPlayerList: true,
    showDroppedWeapons: true,
    showGrenades: true,
    showC4: true,

    showEnemies: true,
    showTeammates: true,
    showViewCones: true,
    showViewLines: true,
    showUtilityLines: true,
    showDroppedUtilityLines: true,
    showMapNames: true,
    showMapHealth: true,
    showMapWeapons: true,
    showMapArmor: true,
    spottedOnly: false,

    effectMode: "map-aware",

    colorDotDead: kDefaultTintDead,

    density: "compact",
    highContrast: false,
    reduceMotion: false,
};
const slice = createSlice({
    name: "radar-settings",
    initialState: () => kDefaultRadarSettings,
    reducers: {
        updateRadarSettings: (state, action: PayloadAction<Partial<RadarSettingsState>>) => {
            Object.assign(state, action.payload);
        },
    },
});

export default persistReducer(
    {
        key: "radar-settings",
        storage: kReduxPersistLocalStorage,
    },
    slice.reducer,
);

export const { updateRadarSettings } = slice.actions;
