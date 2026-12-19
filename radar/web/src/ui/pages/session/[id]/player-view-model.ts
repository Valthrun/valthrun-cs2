import { RadarItemSlot, RadarPlayerItem } from "../../../../backend/definitions";

export const kSlotOrder: Record<RadarItemSlot, number> = {
    primary: 0,
    secondary: 1,
    knife: 2,
    taser: 3,
    bomb: 4,
    grenade: 5,
    other: 6,
};

const slotRank = (item: RadarPlayerItem): number => {
    return kSlotOrder[item.slot ?? "other"] ?? kSlotOrder.other;
};

export const sortItemsBySlot = (items: RadarPlayerItem[]): RadarPlayerItem[] => {
    return [...items].sort((a, b) => slotRank(a) - slotRank(b));
};

export type ItemLanes = {
    primary: RadarPlayerItem | null,
    secondary: RadarPlayerItem | null,
    knife: RadarPlayerItem | null,
    utility: RadarPlayerItem[],
};

export const buildItemLanes = (items: RadarPlayerItem[]): ItemLanes => {
    const sorted = sortItemsBySlot(items);
    const takeSlot = (slot: RadarItemSlot): RadarPlayerItem | null => {
        return sorted.find(item => (item.slot ?? "other") === slot) ?? null;
    };

    return {
        primary: takeSlot("primary"),
        secondary: takeSlot("secondary"),
        knife: takeSlot("knife"),
        utility: sorted.filter(item => {
            const slot = item.slot ?? "other";
            return slot === "grenade" || slot === "bomb" || slot === "taser" || slot === "other";
        }),
    };
};

export const clampHealth = (health: number): number => {
    return Math.min(100, Math.max(0, health));
};

export const healthColor = (isAlive: boolean, health: number): string => {
    if (!isAlive) {
        return "#8b8f98";
    }

    const value = clampHealth(health);
    if (value >= 75) {
        return "#4ade80";
    }
    if (value >= 50) {
        return "#a3e635";
    }
    if (value >= 25) {
        return "#facc15";
    }
    if (value > 0) {
        return "#fb923c";
    }
    return "#ef4444";
};

export const formatMoney = (money: number | undefined | null): string | null => {
    if (money === undefined || money === null) {
        return null;
    }

    return `$${money.toLocaleString("en-US")}`;
};
