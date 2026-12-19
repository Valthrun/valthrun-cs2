import * as React from "react";

export type IconValue = React.ComponentType<any> | string;

type WebpackContext = ((request: string) => any) & { keys: () => string[] };

const kGunContext = import.meta.webpackContext("../../assets/guns", {
    recursive: false,
    regExp: /^\.\/[^/]+\.(svg|png)$/,
    mode: "sync",
}) as WebpackContext;

const kRadarContext = import.meta.webpackContext("../../assets/radar", {
    recursive: false,
    regExp: /^\.\/[^/]+\.(svg|png)$/,
    mode: "sync",
}) as WebpackContext;

const unwrapDefault = (module: any): IconValue => (module && module.default !== undefined ? module.default : module);

const normalizeKey = (name: string): string => {
    const base = name.split("/").pop() ?? name;
    const stem = base.replace(/\.[^.]+$/, "");
    return stem.toLowerCase().replace(/[^a-z0-9]/g, "");
};

const collectIcons = (context: WebpackContext): Map<string, IconValue> => {
    const icons = new Map<string, IconValue>();
    for (const request of context.keys()) {
        icons.set(normalizeKey(request), unwrapDefault(context(request)));
    }
    return icons;
};

const kGunIcons = collectIcons(kGunContext);
const kRadarIcons = collectIcons(kRadarContext);

const kGunAliasEntries: [string, string][] = [
    ["M4A4", "m4a1"],
    ["HKP200", "hkp2000"],
    ["Sg553", "sg556"],
    ["HZgrenade", "hegrenade"],
    ["Incendiary", "incgrenade"],
    ["USPS", "usp_silencer"],
    ["KnifeBayonet", "bayonet"],
    ["KnifesClassic", "knife_css"],
    ["KnifeSurvival", "knife_canis"],
    ["KnifesNavaja", "knife_gypsy_jackknife"],
    ["KnifesNomad", "knife_outdoor"],
    ["KnifesStiletto", "knife_stiletto"],
    ["KnifesTalon", "knife_widowmaker"],
    ["KnifesSkeleton", "knife_skeleton"],
];

const kGunAliases = new Map<string, IconValue>();
for (const [member, stem] of kGunAliasEntries) {
    const icon = kGunIcons.get(normalizeKey(stem));
    if (icon !== undefined) {
        kGunAliases.set(normalizeKey(member), icon);
    }
}

const kMissingWarned = new Set<string>();

const lookupIcon = (
    icons: Map<string, IconValue>,
    aliases: Map<string, IconValue> | null,
    name: string,
    source: string,
): IconValue | null => {
    const key = normalizeKey(name);
    if (!key) {
        return null;
    }

    const icon = icons.get(key) ?? aliases?.get(key) ?? null;
    if (icon === null && !kMissingWarned.has(`${source}:${key}`)) {
        kMissingWarned.add(`${source}:${key}`);
        console.warn(`No ${source} icon found for "${name}" (key "${key}")`);
    }
    return icon;
};

export const getGunIcon = (slug: string): IconValue | null => lookupIcon(kGunIcons, kGunAliases, slug, "weapon");

export const getRadarIcon = (name: string): IconValue | null => lookupIcon(kRadarIcons, null, name, "radar");

export const AssetIcon = React.memo((props: {
    icon: IconValue | null,
    width?: number | string,
    className?: string,
    style?: React.CSSProperties,
}) => {
    const { icon } = props;
    if (!icon) {
        return null;
    }

    if (typeof icon === "string") {
        return React.createElement("img", {
            src: icon,
            width: props.width,
            className: props.className,
            style: props.style,
            draggable: false,
            alt: "",
        });
    }

    return React.createElement(icon, {
        width: props.width,
        className: props.className,
        style: props.style,
    });
});

export const GunIcon = React.memo((props: {
    slug: string,
    width?: number | string,
    className?: string,
    style?: React.CSSProperties,
}) => {
    return React.createElement(AssetIcon, {
        icon: getGunIcon(props.slug),
        width: props.width,
        className: props.className,
        style: props.style,
    });
});
