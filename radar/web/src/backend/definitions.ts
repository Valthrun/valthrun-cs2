// *** DO NOT EDIT ***"
// This file has been automatically generated.
// Invoke ts_gen in radar/shared to regenerate this file
export type U32 = number;
export type U8 = number;
export type I32 = number;
export type F32 = number;
export type U16 = number;
export type RadarPlayerPawn = {
    "controllerEntityId": (U32 | null);
    "pawnEntityId": U32;
    "teamId": U8;
    "playerName": string;
    "playerHealth": I32;

    /**
     * Current armor value (0-100).
     */
    "playerArmor"?: I32;

    /**
     * Whether the pawn currently wears a helmet.
     */
    "playerHasHelmet"?: boolean;

    /**
     * Whether the game currently marks this pawn as spotted.
     */
    "isSpotted"?: boolean;
    "playerHasDefuser": boolean;
    "playerFlashtime": F32;
    "weapon": U16;
    "position": [F32, F32, F32];
    "rotation": F32;
};
export type BombDefuser = {

    /**
     * Total time remaining for a successful bomb defuse
     */
    "timeRemaining": F32;

    /**
     * Total time (in seconds) for the defusal
     */
    "timeTotal": F32;

    /**
     * The defusers player name
     */
    "playerName": string;
};
export type PlantedC4State = (({

    /**
     * Bomb is currently actively ticking
     */
    "state": "active";
} & {

    /**
     * Time remaining (in seconds) until detonation
     */
    "timeDetonation": F32;

    /**
     * Total time (in seconds) for the detonation
     */
    "timeTotal": F32;

    /**
     * Current bomb defuser
     */
    "defuser": (BombDefuser | null);
}) | ({

    /**
     * Bomb has detonated
     */
    "state": "detonated";
} & {
}) | ({

    /**
     * Bomb has been defused
     */
    "state": "defused";
} & {
}));
export type RadarPlantedC4 = {
    "position": [F32, F32, F32];

    /**
     * Planted bomb site
     * 0 = A
     * 1 = B
     */
    "bombSite": U8;
    "state": PlantedC4State;
};
export type RadarC4 = {
    "entityId": U32;
    "position": [F32, F32, F32];
    "ownerEntityId": (U32 | null);
};
export type RadarItemSlot = ("primary" | "secondary" | "knife" | "grenade" | "bomb" | "taser" | "other");
export type RadarPlayerItem = {

    /**
     * Weapon slug/icon key, lowercased WeaponId member name.
     */
    "slug"?: string;

    /**
     * Human readable weapon name.
     */
    "name"?: string;

    /**
     * Inventory slot the item belongs into.
     */
    "slot"?: RadarItemSlot;

    /**
     * Whether the pawn currently holds this item.
     */
    "active"?: boolean;

    /**
     * How many of this item the pawn carries (e.g. two flashbangs).
     */
    "count"?: U32;
};
export type RadarPlayer = {
    "controllerEntityId": U32;
    "pawnEntityId": (U32 | null);
    "playerName": string;
    "teamId": U8;
    "playerHealth": I32;
    "isAlive": boolean;

    /**
     * Weapon slug/icon key of the pawn's active weapon; empty while the pawn is gone.
     */
    "weaponSlug": string;
    "weaponName": string;

    /**
     * Current money of the controller (m_iAccount); 0 when the client does not report it.
     */
    "money"?: I32;

    /**
     * Everything the pawn is carrying; empty while the pawn is gone.
     */
    "items"?: (RadarPlayerItem)[];
};
export type RadarDroppedWeapon = {
    "entityId": U32;
    "position": [F32, F32, F32];

    /**
     * Weapon slug/icon key, lowercased WeaponId member name.
     */
    "weaponSlug": string;
    "weaponName": string;
};
export type RadarGrenadeKind = ("smoke" | "he" | "flash" | "decoy" | "molotov" | "inferno");
export type RadarGrenade = {
    "entityId": U32;
    "kind": RadarGrenadeKind;
    "position": [F32, F32, F32];
};
export type RadarState = {
    "worldName": string;
    "playerPawns": (RadarPlayerPawn)[];
    "plantedC4": (RadarPlantedC4 | null);
    "c4Entities": (RadarC4)[];

    /**
     * T/CT player list; controller based so dead players stay listed.
     */
    "players"?: (RadarPlayer)[];

    /**
     * Guns and grenades lying on the ground.
     */
    "droppedWeapons"?: (RadarDroppedWeapon)[];

    /**
     * In-flight grenades and active fires.
     */
    "grenades"?: (RadarGrenade)[];
    "localControllerEntityId": (U32 | null);
};
export type Usize = number;
export type S2CMessage = ({
    "type": "response-success";
    "payload": {
    };
} | {
    "type": "response-error";
    "payload": {
        "error": string;
    };
} | {
    "type": "response-invalid-client-state";
    "payload": {
    };
} | {
    "type": "response-initialize-publish";
    "payload": {
        "session_id": string;
        "session_auth_token": string;
    };
} | {
    "type": "response-subscribe-success";
    "payload": {
    };
} | {
    "type": "response-session-invalid-id";
    "payload": {
    };
} | {
    "type": "notify-radar-state";
    "payload": {
        "state": RadarState;
    };
} | {
    "type": "notify-view-count";
    "payload": {
        "viewers": Usize;
    };
} | {
    "type": "notify-session-closed";
    "payload": {
    };
});
export type C2SMessage = ({
    "type": "initialize-publish";
    "payload": {
        "session_auth_token"?: (string | null);
    };
} | {
    "type": "initialize-subscribe";
    "payload": {
        "session_id": string;
    };
} | {
    "type": "notify-radar-state";
    "payload": {
        "state": RadarState;
    };
} | {
    "type": "disconnect";
    "payload": {
        "reason": string;
    };
});
export type HandshakeProtocolV1 = ({
    "InitializePublish": {
        "version": U32;
    };
} | {
    "InitializeSubscribe": {
        "version": U32;
    };
} | {
    "ResponseError": {
        "error": string;
    };
});
export type HandshakeProtocolV2 = ({
    "type": "request-initialize";
    "payload": {
        "clientVersion": U32;
    };
} | {
    "type": "response-success";
    "payload": {
        "serverVersion": U32;
    };
} | {
    "type": "response-incompatible";
    "payload": {
        "supportedVersions": (U32)[];
    };
} | {
    "type": "response-generic-failure";
    "payload": {
        "message": string;
    };
});
export type HandshakeMessage = (HandshakeProtocolV1 | HandshakeProtocolV2);
