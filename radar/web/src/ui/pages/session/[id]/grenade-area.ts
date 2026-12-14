import { useEffect, useRef, useState } from "react";
import { LoadedMap } from "../../../../map-info";
import { getMapPosition } from "../../../../map-info/geometry";

export type GrenadeArea = {
    maskUrl: string;
    borderUrl: string;
};

export type WallGrid = {
    blocked: Uint8Array;
};

export type ReachableArea = {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    startX: number;
    startY: number;
    radiusCells: number;
    width: number;
    height: number;
    visited: Uint8Array;
};

const GRID_SIZE = 1024;
const MASK_SIZE = 160;
const BUILD_INTERVAL_MS = 150;
const MAX_WALL_GRID_CACHE = 6;

const kBorderColor = "rgba(180, 184, 192, .85)";

const kWallGridCache = new Map<string, Promise<WallGrid | null>>();

const loadImage = (url: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error(`failed to load ${url}`));
        image.src = url;
    });
};

const buildWallGrid = async (imageUrl: string): Promise<WallGrid | null> => {
    try {
        const image = await loadImage(imageUrl);
        const canvas = document.createElement("canvas");
        canvas.width = GRID_SIZE;
        canvas.height = GRID_SIZE;

        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) {
            return null;
        }

        context.drawImage(image, 0, 0, GRID_SIZE, GRID_SIZE);
        const pixels = context.getImageData(0, 0, GRID_SIZE, GRID_SIZE).data;
        const blocked = new Uint8Array(GRID_SIZE * GRID_SIZE);

        for (let index = 0; index < blocked.length; index++) {
            if (pixels[index * 4 + 3] < 128) {
                blocked[index] = 1;
            }
        }

        return { blocked };
    } catch {
        return null;
    }
};

const getWallGrid = (imageUrl: string): Promise<WallGrid | null> => {
    const cached = kWallGridCache.get(imageUrl);
    if (cached) {
        kWallGridCache.delete(imageUrl);
        kWallGridCache.set(imageUrl, cached);
        return cached;
    }

    const promise = buildWallGrid(imageUrl);
    kWallGridCache.set(imageUrl, promise);
    while (kWallGridCache.size > MAX_WALL_GRID_CACHE) {
        const oldest = kWallGridCache.keys().next().value;
        if (oldest === undefined) {
            break;
        }
        kWallGridCache.delete(oldest);
    }
    return promise;
};

const findWalkableStart = (grid: WallGrid, cellX: number, cellY: number): number => {
    const direct = cellY * GRID_SIZE + cellX;
    if (!grid.blocked[direct]) {
        return direct;
    }

    for (let radius = 1; radius <= 8; radius++) {
        for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
                if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) {
                    continue;
                }

                const x = cellX + dx;
                const y = cellY + dy;
                if (x < 0 || y < 0 || x >= GRID_SIZE || y >= GRID_SIZE) {
                    continue;
                }

                const index = y * GRID_SIZE + x;
                if (!grid.blocked[index]) {
                    return index;
                }
            }
        }
    }

    return -1;
};

export const computeReachableArea = (
    grid: WallGrid,
    start: [number, number],
    radiusWorld: number,
    scaleForLevel: number,
    imageWidthForLevel: number,
): ReachableArea | null => {
    const radiusCells = radiusWorld * GRID_SIZE / (scaleForLevel * imageWidthForLevel);
    if (!Number.isFinite(radiusCells) || radiusCells < 0.75) {
        return null;
    }

    const cellX = Math.floor(start[0] / 100 * GRID_SIZE);
    const cellY = Math.floor(start[1] / 100 * GRID_SIZE);
    if (cellX < 0 || cellY < 0 || cellX >= GRID_SIZE || cellY >= GRID_SIZE) {
        return null;
    }

    const startIndex = findWalkableStart(grid, cellX, cellY);
    if (startIndex < 0) {
        return null;
    }

    const startX = startIndex % GRID_SIZE;
    const startY = Math.floor(startIndex / GRID_SIZE);
    const minX = Math.max(0, Math.floor(startX - radiusCells - 1));
    const maxX = Math.min(GRID_SIZE - 1, Math.ceil(startX + radiusCells + 1));
    const minY = Math.max(0, Math.floor(startY - radiusCells - 1));
    const maxY = Math.min(GRID_SIZE - 1, Math.ceil(startY + radiusCells + 1));
    const width = maxX - minX + 1;
    const height = maxY - minY + 1;
    const visited = new Uint8Array(width * height);

    const startLocal = (startY - minY) * width + (startX - minX);
    visited[startLocal] = 1;
    const queue: number[] = [startLocal];

    while (queue.length > 0) {
        const local = queue.pop() as number;
        const x = minX + local % width;
        const y = minY + Math.floor(local / width);
        const neighbors = [
            [x - 1, y],
            [x + 1, y],
            [x, y - 1],
            [x, y + 1],
        ];

        for (const [nx, ny] of neighbors) {
            if (nx < minX || nx > maxX || ny < minY || ny > maxY) {
                continue;
            }

            const neighborLocal = (ny - minY) * width + (nx - minX);
            if (visited[neighborLocal] || grid.blocked[ny * GRID_SIZE + nx]) {
                continue;
            }

            visited[neighborLocal] = 1;
            queue.push(neighborLocal);
        }
    }

    for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
            const local = (y - minY) * width + (x - minX);
            if (!visited[local]) {
                continue;
            }

            const dx = (x + 0.5) - (startX + 0.5);
            const dy = (y + 0.5) - (startY + 0.5);
            if (dx * dx + dy * dy > radiusCells * radiusCells) {
                visited[local] = 0;
            }
        }
    }

    return { minX, maxX, minY, maxY, startX, startY, radiusCells, width, height, visited };
};

export const isReachableCell = (area: ReachableArea, x: number, y: number): boolean => {
    if (x < area.minX || x > area.maxX || y < area.minY || y > area.maxY) {
        return false;
    }
    return area.visited[(y - area.minY) * area.width + (x - area.minX)] === 1;
};

export const buildArea = (
    grid: WallGrid,
    start: [number, number],
    radiusWorld: number,
    scaleForLevel: number,
    imageWidthForLevel: number,
): GrenadeArea | null => {
    const area = computeReachableArea(grid, start, radiusWorld, scaleForLevel, imageWidthForLevel);
    if (!area) {
        return null;
    }

    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = MASK_SIZE;
    maskCanvas.height = MASK_SIZE;
    const maskContext = maskCanvas.getContext("2d");
    if (!maskContext) {
        return null;
    }

    const borderCanvas = document.createElement("canvas");
    borderCanvas.width = MASK_SIZE;
    borderCanvas.height = MASK_SIZE;
    const borderContext = borderCanvas.getContext("2d");
    if (!borderContext) {
        return null;
    }

    const cellPixelSize = MASK_SIZE / (area.radiusCells * 2);
    const originX = area.startX + 0.5 - area.radiusCells;
    const originY = area.startY + 0.5 - area.radiusCells;
    const borderWidth = Math.min(2, Math.max(1, cellPixelSize * 0.55));

    for (let y = area.minY; y <= area.maxY; y++) {
        for (let x = area.minX; x <= area.maxX; x++) {
            if (!isReachableCell(area, x, y)) {
                continue;
            }

            const left = (x - originX) * cellPixelSize;
            const top = (y - originY) * cellPixelSize;
            if (left + cellPixelSize < 0 || top + cellPixelSize < 0 || left > MASK_SIZE || top > MASK_SIZE) {
                continue;
            }

            maskContext.fillStyle = "#fff";
            maskContext.fillRect(left, top, cellPixelSize + 0.5, cellPixelSize + 0.5);

            const neighborOffsets = [[1, 0], [-1, 0], [0, 1], [0, -1]];
            for (const [ox, oy] of neighborOffsets) {
                const nx = x + ox;
                const ny = y + oy;
                const outside = nx < 0 || ny < 0 || nx >= GRID_SIZE || ny >= GRID_SIZE;
                if (!outside && !grid.blocked[ny * GRID_SIZE + nx]) {
                    continue;
                }

                borderContext.fillStyle = kBorderColor;
                if (ox !== 0) {
                    const edgeX = ox > 0 ? left + cellPixelSize : left - borderWidth;
                    borderContext.fillRect(edgeX, top, borderWidth, cellPixelSize + 0.5);
                } else {
                    const edgeY = oy > 0 ? top + cellPixelSize : top - borderWidth;
                    borderContext.fillRect(left, edgeY, cellPixelSize + 0.5, borderWidth);
                }
            }
        }
    }

    return {
        maskUrl: maskCanvas.toDataURL("image/png"),
        borderUrl: borderCanvas.toDataURL("image/png"),
    };
};

export type GrenadeAreaParams = {
    imageUrl?: string;
    map: LoadedMap | null;
    level: string;
    position: [number, number, number];
    radiusWorld: number;
    enabled?: boolean;
};

export const grenadeAreaKey = (params: Pick<GrenadeAreaParams, "imageUrl" | "level" | "enabled">): string => {
    return `${params.enabled === false ? "0" : "1"}|${params.level}|${params.imageUrl ?? ""}`;
};

export const useGrenadeArea = (params: GrenadeAreaParams): GrenadeArea | null => {
    const [state, setState] = useState<{ key: string, area: GrenadeArea | null }>({ key: "", area: null });
    const lastBuild = useRef(0);
    const { imageUrl, map, level, radiusWorld, position, enabled = true } = params;
    const key = grenadeAreaKey({ imageUrl, level, enabled });
    const [x, y, z] = position;
    const qx = Math.round(x / 16) * 16;
    const qy = Math.round(y / 16) * 16;
    const qz = Math.round(z / 16) * 16;

    useEffect(() => {
        if (!enabled || !imageUrl || !map) {
            return;
        }

        let cancelled = false;
        const delay = Math.max(0, BUILD_INTERVAL_MS - (performance.now() - lastBuild.current));
        const timer = setTimeout(() => {
            if (cancelled) {
                return;
            }

            lastBuild.current = performance.now();
            const volume = map.volumes.find(entry => entry.name === level);
            const scaleForLevel = volume?.scale ?? map.scale;
            const imageWidthForLevel = volume ? 1024 : map.imageWidth;
            const start = getMapPosition(map, [qx, qy, qz]);

            getWallGrid(imageUrl).then(grid => {
                if (cancelled || !grid) {
                    return;
                }

                const result = buildArea(grid, start, radiusWorld, scaleForLevel, imageWidthForLevel);
                if (!cancelled) {
                    setState({ key, area: result });
                }
            }).catch(() => {
            });
        }, delay);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [enabled, imageUrl, map, level, radiusWorld, qx, qy, qz, key]);

    return state.key === key ? state.area : null;
};
