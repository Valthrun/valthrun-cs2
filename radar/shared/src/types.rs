use serde::{
    Deserialize,
    Serialize,
};
use typescript_type_def::TypeDef;

#[derive(Serialize, Deserialize, Clone, Debug, TypeDef)]
#[serde(rename_all = "camelCase")]
pub struct BombDefuser {
    pub time_remaining: f32,

    pub time_total: f32,

    pub player_name: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, TypeDef)]
#[serde(rename_all = "kebab-case", tag = "state")]
pub enum PlantedC4State {
    Active {
        #[serde(rename = "timeDetonation")]
        time_detonation: f32,

        #[serde(rename = "timeTotal")]
        time_total: f32,

        defuser: Option<BombDefuser>,
    },

    Detonated {},

    Defused {},
}

#[derive(Serialize, Deserialize, Clone, Debug, TypeDef)]
#[serde(rename_all = "camelCase")]
pub struct RadarState {
    pub world_name: String,
    pub player_pawns: Vec<RadarPlayerPawn>,

    pub planted_c4: Option<RadarPlantedC4>,
    pub c4_entities: Vec<RadarC4>,

    #[serde(default)]
    pub players: Vec<RadarPlayer>,

    #[serde(default)]
    pub dropped_weapons: Vec<RadarDroppedWeapon>,

    #[serde(default)]
    pub grenades: Vec<RadarGrenade>,

    pub local_controller_entity_id: Option<u32>,
}

#[derive(Serialize, Deserialize, Clone, Debug, TypeDef)]
#[serde(rename_all = "camelCase")]
pub struct RadarPlayer {
    pub controller_entity_id: u32,
    pub pawn_entity_id: Option<u32>,

    pub player_name: String,
    pub team_id: u8,
    pub player_health: i32,
    pub is_alive: bool,

    pub weapon_slug: String,
    pub weapon_name: String,

    #[serde(default)]
    pub money: i32,

    #[serde(default)]
    pub items: Vec<RadarPlayerItem>,
}

#[derive(Serialize, Deserialize, Clone, Debug, TypeDef)]
#[serde(rename_all = "camelCase")]
pub struct RadarPlayerItem {
    #[serde(default)]
    pub slug: String,

    #[serde(default)]
    pub name: String,

    #[serde(default)]
    pub slot: RadarItemSlot,

    #[serde(default)]
    pub active: bool,

    #[serde(default)]
    pub count: u32,
}

#[derive(Serialize, Deserialize, Clone, Debug, TypeDef, Default)]
#[serde(rename_all = "kebab-case")]
pub enum RadarItemSlot {
    Primary,
    Secondary,
    Knife,
    Grenade,
    Bomb,
    Taser,

    #[default]
    Other,
}

#[derive(Serialize, Deserialize, Clone, Debug, TypeDef)]
#[serde(rename_all = "camelCase")]
pub struct RadarDroppedWeapon {
    pub entity_id: u32,
    pub position: [f32; 3],

    pub weapon_slug: String,
    pub weapon_name: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, TypeDef)]
#[serde(rename_all = "kebab-case")]
pub enum RadarGrenadeKind {
    Smoke,
    He,
    Flash,
    Decoy,
    Molotov,
    Inferno,
}

#[derive(Serialize, Deserialize, Clone, Debug, TypeDef)]
#[serde(rename_all = "camelCase")]
pub struct RadarGrenade {
    pub entity_id: u32,
    pub kind: RadarGrenadeKind,
    pub position: [f32; 3],
}

#[derive(Serialize, Deserialize, Clone, Debug, TypeDef)]
#[serde(rename_all = "camelCase")]
pub struct RadarPlayerPawn {
    pub controller_entity_id: Option<u32>,
    pub pawn_entity_id: u32,
    pub team_id: u8,

    pub player_name: String,
    pub player_health: i32,

    #[serde(default)]
    pub player_armor: i32,

    #[serde(default)]
    pub player_has_helmet: bool,

    #[serde(default)]
    pub is_spotted: bool,

    pub player_has_defuser: bool,
    pub player_flashtime: f32,

    pub weapon: u16,

    pub position: [f32; 3],
    pub rotation: f32,
}

#[derive(Serialize, Deserialize, Clone, Debug, TypeDef)]
#[serde(rename_all = "camelCase")]
pub struct RadarPlantedC4 {
    pub position: [f32; 3],

    pub bomb_site: u8,

    pub state: PlantedC4State,
}

#[derive(Serialize, Deserialize, Clone, Debug, TypeDef)]
#[serde(rename_all = "camelCase")]
pub struct RadarC4 {
    pub entity_id: u32,
    pub position: [f32; 3],
    pub owner_entity_id: Option<u32>,
}
