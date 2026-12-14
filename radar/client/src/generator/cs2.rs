use std::{
    collections::BTreeMap,
    ffi::CStr,
    ops::Deref,
};

use anyhow::Context;
use cs2::{
    CEntityIdentityEx,
    ClassNameCache,
    StateCS2Memory,
    StateCurrentMap,
    StateEntityList,
    StateGlobals,
    StateLocalPlayerController,
    StatePawnInfo,
    WeaponId,
    WEAPON_FLAG_TYPE_GRENADE,
    WEAPON_FLAG_TYPE_KNIFE,
    WEAPON_FLAG_TYPE_MACHINE_GUN,
    WEAPON_FLAG_TYPE_PISTOL,
    WEAPON_FLAG_TYPE_RIFLE,
    WEAPON_FLAG_TYPE_SHOTGUN,
    WEAPON_FLAG_TYPE_SMG,
    WEAPON_FLAG_TYPE_SNIPER_RIFLE,
};
use cs2_schema_cutl::EntityHandle;
use cs2_schema_generated::cs2::client::{
    CBasePlayerController,
    CCSPlayerController,
    CEntityIdentity,
    CEntityInstance,
    C_BaseEntity,
    C_BasePlayerPawn,
    C_CSPlayerPawn,
    C_EconEntity,
    C_PlantedC4,
    C_C4,
};
use obfstr::obfstr;
use radar_shared::{
    BombDefuser,
    PlantedC4State,
    RadarC4,
    RadarDroppedWeapon,
    RadarGrenade,
    RadarGrenadeKind,
    RadarItemSlot,
    RadarPlantedC4,
    RadarPlayer,
    RadarPlayerItem,
    RadarPlayerPawn,
    RadarState,
};
use raw_struct::Copy;
use utils_state::StateRegistry;

use super::RadarGenerator;

fn is_dropped_weapon_class(entity_class: &str) -> bool {
    entity_class.starts_with("C_Weapon")
        || matches!(
            entity_class,
            "C_AK47"
                | "C_DEagle"
                | "C_Knife"
                | "C_SmokeGrenade"
                | "C_HEGrenade"
                | "C_Flashbang"
                | "C_DecoyGrenade"
                | "C_MolotovGrenade"
                | "C_IncendiaryGrenade"
                | "C_Item_Healthshot"
        )
}

fn grenade_kind_for_class(entity_class: &str) -> Option<RadarGrenadeKind> {
    Some(match entity_class {
        "C_SmokeGrenadeProjectile" => RadarGrenadeKind::Smoke,
        "C_HEGrenadeProjectile" => RadarGrenadeKind::He,
        "C_FlashbangProjectile" => RadarGrenadeKind::Flash,
        "C_DecoyProjectile" => RadarGrenadeKind::Decoy,
        "C_MolotovProjectile" => RadarGrenadeKind::Molotov,
        "C_Inferno" => RadarGrenadeKind::Inferno,
        _ => return None,
    })
}

struct OwnedWeapon {
    owner_entity_id: u32,
    weapon_id: WeaponId,
}

enum WeaponScan {
    Dropped(RadarDroppedWeapon),

    Owned(OwnedWeapon),
}

fn item_slot_for(weapon_id: WeaponId) -> RadarItemSlot {
    const SECONDARY_IDS: &[u16] = &[
        1,
        2,
        3,
        4,
        30,
        32,
        36,
        61,
        63,
        64,
    ];

    match weapon_id {
        WeaponId::C4 => return RadarItemSlot::Bomb,
        WeaponId::Taser => return RadarItemSlot::Taser,
        _ => {}
    }

    if SECONDARY_IDS.contains(&weapon_id.id()) {
        return RadarItemSlot::Secondary;
    }

    let flags = weapon_id.flags();
    if flags & WEAPON_FLAG_TYPE_KNIFE != 0 {
        return RadarItemSlot::Knife;
    }
    if flags & WEAPON_FLAG_TYPE_GRENADE != 0 {
        return RadarItemSlot::Grenade;
    }
    if flags & WEAPON_FLAG_TYPE_PISTOL != 0 {
        return RadarItemSlot::Secondary;
    }

    let primary_mask = WEAPON_FLAG_TYPE_RIFLE
        | WEAPON_FLAG_TYPE_SNIPER_RIFLE
        | WEAPON_FLAG_TYPE_SMG
        | WEAPON_FLAG_TYPE_SHOTGUN
        | WEAPON_FLAG_TYPE_MACHINE_GUN;
    if flags & primary_mask != 0 {
        return RadarItemSlot::Primary;
    }

    RadarItemSlot::Other
}

fn planted_c4_to_radar_state(
    generator: &CS2RadarGenerator,
    planted_c4: &dyn C_PlantedC4,
) -> anyhow::Result<PlantedC4State> {
    if planted_c4.m_bBombDefused()? {
        return Ok(PlantedC4State::Defused {});
    }

    let globals = generator.states.resolve::<StateGlobals>(())?;
    let time_fuse = planted_c4.m_flC4Blow()?.m_Value()?;
    if time_fuse <= globals.time_2()? {
        return Ok(PlantedC4State::Detonated {});
    }

    let memory = generator.states.resolve::<StateCS2Memory>(())?;
    let entities = generator.states.resolve::<StateEntityList>(())?;
    let time_total = planted_c4.m_flTimerLength()?;

    let defuser = if planted_c4.m_bBeingDefused()? {
        let time_defuse = planted_c4.m_flDefuseCountDown()?.m_Value()?;
        let time_total = planted_c4.m_flDefuseLength()?;

        let handle_defuser = planted_c4.m_hBombDefuser()?;
        let defuser = entities
            .entity_from_handle(&handle_defuser)
            .with_context(|| obfstr!("missing bomb defuser player pawn").to_string())?
            .value_reference(memory.view_arc())
            .context("entity nullptr")?;

        let defuser_controller = defuser.m_hController()?;
        let defuser_controller = entities
            .entity_from_handle(&defuser_controller)
            .with_context(|| obfstr!("missing bomb defuser controller").to_string())?
            .value_reference(memory.view_arc())
            .context("entity nullptr")?;

        let defuser_name = CStr::from_bytes_until_nul(&defuser_controller.m_iszPlayerName()?)
            .ok()
            .map(CStr::to_string_lossy)
            .unwrap_or("Name Error".into())
            .to_string();

        Some(BombDefuser {
            time_remaining: time_defuse - globals.time_2()?,
            time_total,

            player_name: defuser_name,
        })
    } else {
        None
    };

    Ok(PlantedC4State::Active {
        time_detonation: time_fuse - globals.time_2()?,
        time_total,
        defuser,
    })
}

pub struct CS2RadarGenerator {
    states: StateRegistry,
}

impl CS2RadarGenerator {
    pub fn new(states: StateRegistry) -> anyhow::Result<Self> {
        Ok(Self { states })
    }

    fn generate_pawn_info(
        &self,
        player_pawn_handle: EntityHandle<dyn C_CSPlayerPawn>,
    ) -> anyhow::Result<RadarPlayerPawn> {
        let pawn_info = self.states.resolve::<StatePawnInfo>(player_pawn_handle)?;

        Ok(RadarPlayerPawn {
            controller_entity_id: pawn_info.controller_entity_id,
            pawn_entity_id: pawn_info.pawn_entity_id,

            player_name: pawn_info.player_name.clone().unwrap_or_default(),
            player_flashtime: pawn_info.player_flashtime,
            player_has_defuser: pawn_info.player_has_defuser,
            player_health: pawn_info.player_health,
            player_armor: pawn_info.player_armor,
            player_has_helmet: pawn_info.player_has_helmet,
            is_spotted: pawn_info.player_is_spotted,

            position: [
                pawn_info.position.x,
                pawn_info.position.y,
                pawn_info.position.z,
            ],
            rotation: pawn_info.rotation,

            team_id: pawn_info.team_id,
            weapon: pawn_info.weapon.id(),
        })
    }

    fn read_controller_player(
        &self,
        identity: &Copy<dyn CEntityIdentity>,
    ) -> anyhow::Result<Option<RadarPlayer>> {
        let memory = self.states.resolve::<StateCS2Memory>(())?;
        let Some(controller) = identity
            .entity_ptr::<dyn CCSPlayerController>()?
            .value_reference(memory.view_arc())
        else {
            return Ok(None);
        };

        let team_id = controller.m_iPendingTeamNum()?;
        if team_id != 2 && team_id != 3 {
            return Ok(None);
        }

        if controller.m_iCoachingTeam()? != 0 {
            return Ok(None);
        }

        let player_name = CStr::from_bytes_until_nul(&controller.m_iszPlayerName()?)
            .ok()
            .map(CStr::to_string_lossy)
            .unwrap_or_default()
            .to_string();

        let pawn_handle = controller.m_hPlayerPawn()?;
        let is_alive = controller.m_bPawnIsAlive()?;

        let money = controller
            .m_pInGameMoneyServices()?
            .value_reference(memory.view_arc())
            .and_then(|services| services.m_iAccount().ok())
            .unwrap_or(0);

        Ok(Some(RadarPlayer {
            controller_entity_id: identity.handle::<()>()?.get_entity_index(),
            pawn_entity_id: if pawn_handle.is_valid() {
                Some(pawn_handle.get_entity_index())
            } else {
                None
            },

            player_name,
            team_id,
            player_health: if is_alive {
                controller.m_iPawnHealth()? as i32
            } else {
                0
            },
            is_alive,

            weapon_slug: String::new(),
            weapon_name: String::new(),

            money,
            items: Vec::new(),
        }))
    }

    fn read_weapon_entity(
        &self,
        identity: &Copy<dyn CEntityIdentity>,
    ) -> anyhow::Result<Option<WeaponScan>> {
        let memory = self.states.resolve::<StateCS2Memory>(())?;
        let Some(weapon) = identity
            .entity_ptr::<dyn C_BaseEntity>()?
            .value_reference(memory.view_arc())
        else {
            return Ok(None);
        };

        let owner = weapon.m_hOwnerEntity()?;
        let item_definition = weapon
            .cast::<dyn C_EconEntity>()
            .m_AttributeManager()?
            .m_Item()?
            .m_iItemDefinitionIndex()?;
        let weapon_id = WeaponId::from_id(item_definition).unwrap_or(WeaponId::Unknown);

        if owner.is_valid() {
            return Ok(Some(WeaponScan::Owned(OwnedWeapon {
                owner_entity_id: owner.get_entity_index(),
                weapon_id,
            })));
        }

        let position = weapon
            .m_pGameSceneNode()?
            .value_reference(memory.view_arc())
            .context("m_pGameSceneNode nullptr")?
            .m_vecAbsOrigin()?;

        Ok(Some(WeaponScan::Dropped(RadarDroppedWeapon {
            entity_id: identity.handle::<()>()?.get_entity_index(),
            position,
            weapon_slug: weapon_id.name().to_lowercase(),
            weapon_name: weapon_id.display_name().to_string(),
        })))
    }

    fn read_grenade(
        &self,
        identity: &Copy<dyn CEntityIdentity>,
        kind: RadarGrenadeKind,
    ) -> anyhow::Result<Option<RadarGrenade>> {
        let memory = self.states.resolve::<StateCS2Memory>(())?;
        let Some(grenade) = identity
            .entity_ptr::<dyn C_BaseEntity>()?
            .value_reference(memory.view_arc())
        else {
            return Ok(None);
        };

        let position = grenade
            .m_pGameSceneNode()?
            .value_reference(memory.view_arc())
            .context("m_pGameSceneNode nullptr")?
            .m_vecAbsOrigin()?;

        Ok(Some(RadarGrenade {
            entity_id: identity.handle::<()>()?.get_entity_index(),
            kind,
            position,
        }))
    }

    fn resolve_local_controller_id(&self) -> anyhow::Result<Option<u32>> {
        let memory = self.states.resolve::<StateCS2Memory>(())?;
        let local_controller = self.states.resolve::<StateLocalPlayerController>(())?;

        let Some(local_controller) = local_controller.instance.value_reference(memory.view_arc())
        else {
            return Ok(None);
        };

        let controller_id = local_controller
            .m_pEntity()?
            .value_reference(memory.view_arc())
            .context("m_pEntity nullptr")?
            .handle::<()>()?
            .get_entity_index();
        Ok(Some(controller_id))
    }

    fn scan_entities(
        &self,
        radar_state: &mut RadarState,
        owned_weapons: &mut Vec<OwnedWeapon>,
    ) -> anyhow::Result<()> {
        let entities = self.states.resolve::<StateEntityList>(())?;
        for entity_identity in entities.entities() {
            self.scan_entity(entity_identity, radar_state, owned_weapons)?;
        }
        Ok(())
    }

    fn scan_entity(
        &self,
        identity: &Copy<dyn CEntityIdentity>,
        radar_state: &mut RadarState,
        owned_weapons: &mut Vec<OwnedWeapon>,
    ) -> anyhow::Result<()> {
        let class_name_cache = self.states.resolve::<ClassNameCache>(())?;
        let Some(entity_class) = class_name_cache.lookup(&identity.entity_class_info()?)? else {
            log::warn!(
                "Failed to get entity class info {:X}",
                identity.entity_class_info()?.address,
            );
            return Ok(());
        };

        match entity_class.as_str() {
            "C_CSPlayerPawn" => self.scan_player_pawn(identity, radar_state),
            "C_PlantedC4" => self.scan_planted_c4(identity, radar_state),
            "C_C4" => self.scan_c4(identity, radar_state, owned_weapons),
            "CCSPlayerController" => self.scan_controller(identity, radar_state),
            class => self.scan_weapon_or_grenade(class, identity, radar_state, owned_weapons),
        }
    }

    fn scan_player_pawn(
        &self,
        identity: &Copy<dyn CEntityIdentity>,
        radar_state: &mut RadarState,
    ) -> anyhow::Result<()> {
        match self.generate_pawn_info(identity.handle()?) {
            Ok(info) => radar_state.player_pawns.push(info),
            Err(error) => log::warn!(
                "Failed to generate player pawn ESP info for {}: {:#}",
                entity_index(identity),
                error
            ),
        }
        Ok(())
    }

    fn scan_controller(
        &self,
        identity: &Copy<dyn CEntityIdentity>,
        radar_state: &mut RadarState,
    ) -> anyhow::Result<()> {
        match self.read_controller_player(identity) {
            Ok(Some(player)) => radar_state.players.push(player),
            Ok(None) => {}
            Err(error) => log::warn!(
                "Failed to read player controller {}: {:#}",
                entity_index(identity),
                error
            ),
        }
        Ok(())
    }

    fn scan_weapon_or_grenade(
        &self,
        class: &str,
        identity: &Copy<dyn CEntityIdentity>,
        radar_state: &mut RadarState,
        owned_weapons: &mut Vec<OwnedWeapon>,
    ) -> anyhow::Result<()> {
        if is_dropped_weapon_class(class) {
            match self.read_weapon_entity(identity) {
                Ok(Some(WeaponScan::Dropped(weapon))) => radar_state.dropped_weapons.push(weapon),
                Ok(Some(WeaponScan::Owned(weapon))) => owned_weapons.push(weapon),
                Ok(None) => {}
                Err(error) => log::warn!(
                    "Failed to read weapon {}: {:#}",
                    entity_index(identity),
                    error
                ),
            }
        } else if let Some(kind) = grenade_kind_for_class(class) {
            match self.read_grenade(identity, kind) {
                Ok(Some(grenade)) => radar_state.grenades.push(grenade),
                Ok(None) => {}
                Err(error) => log::warn!(
                    "Failed to read grenade {}: {:#}",
                    entity_index(identity),
                    error
                ),
            }
        }
        Ok(())
    }

    fn scan_planted_c4(
        &self,
        identity: &Copy<dyn CEntityIdentity>,
        radar_state: &mut RadarState,
    ) -> anyhow::Result<()> {
        if let Some(planted_c4) = self.read_planted_c4(identity)? {
            radar_state.planted_c4 = Some(planted_c4);
        }
        Ok(())
    }

    fn read_planted_c4(
        &self,
        identity: &Copy<dyn CEntityIdentity>,
    ) -> anyhow::Result<Option<RadarPlantedC4>> {
        let memory = self.states.resolve::<StateCS2Memory>(())?;
        let planted_c4 = identity
            .entity_ptr::<dyn C_PlantedC4>()?
            .value_copy(memory.view())?
            .context("null entity ptr")?;

        if !planted_c4.m_bC4Activated()? {
            return Ok(None);
        }

        let position = planted_c4
            .m_pGameSceneNode()?
            .value_reference(memory.view_arc())
            .context("m_pGameSceneNode nullptr")?
            .m_vecAbsOrigin()?;
        let bomb_site = planted_c4.m_nBombSite()? as u8;

        match planted_c4_to_radar_state(self, planted_c4.deref()) {
            Ok(state) => Ok(Some(RadarPlantedC4 {
                position,
                bomb_site,
                state,
            })),
            Err(err) => {
                log::warn!("Failed to generate planted C4 state: {}", err);
                Ok(None)
            }
        }
    }

    fn scan_c4(
        &self,
        identity: &Copy<dyn CEntityIdentity>,
        radar_state: &mut RadarState,
        owned_weapons: &mut Vec<OwnedWeapon>,
    ) -> anyhow::Result<()> {
        let Some(c4) = self.read_c4_entity(identity)? else {
            return Ok(());
        };

        if let Some(owner_entity_id) = c4.owner_entity_id {
            owned_weapons.push(OwnedWeapon {
                owner_entity_id,
                weapon_id: WeaponId::C4,
            });
        }

        radar_state.c4_entities.push(c4);
        Ok(())
    }

    fn read_c4_entity(
        &self,
        identity: &Copy<dyn CEntityIdentity>,
    ) -> anyhow::Result<Option<RadarC4>> {
        let memory = self.states.resolve::<StateCS2Memory>(())?;
        let c4 = identity
            .entity_ptr::<dyn C_C4>()?
            .value_copy(memory.view())?
            .context("entity ptr null")?;

        if c4.m_bBombPlanted()? {
            return Ok(None);
        }

        let owner = c4.m_hOwnerEntity()?;
        let position = c4
            .m_pGameSceneNode()?
            .value_reference(memory.view_arc())
            .context("m_pGameSceneNode nullptr")?
            .m_vecAbsOrigin()?;

        Ok(Some(RadarC4 {
            entity_id: entity_index(identity),
            position,
            owner_entity_id: if owner.is_valid() {
                Some(owner.get_entity_index())
            } else {
                None
            },
        }))
    }
}

fn entity_index(identity: &Copy<dyn CEntityIdentity>) -> u32 {
    identity
        .handle::<()>()
        .ok()
        .map(|handle| handle.get_entity_index())
        .unwrap_or_default()
}

fn carried_items(player: &RadarPlayer, owned_weapons: &[OwnedWeapon]) -> Vec<RadarPlayerItem> {
    let mut carried: BTreeMap<u16, u32> = BTreeMap::new();
    for owned in owned_weapons {
        let is_owned_by_player = player.pawn_entity_id == Some(owned.owner_entity_id)
            || player.controller_entity_id == owned.owner_entity_id;
        if is_owned_by_player {
            *carried.entry(owned.weapon_id.id()).or_insert(0) += 1;
        }
    }

    carried
        .iter()
        .filter_map(|(&weapon_definition, &count)| {
            let weapon = WeaponId::from_id(weapon_definition)?;
            if weapon == WeaponId::Unknown {
                return None;
            }

            let slug = weapon.name().to_lowercase();
            let active = !player.weapon_slug.is_empty() && slug == player.weapon_slug;

            Some(RadarPlayerItem {
                slug,
                name: weapon.display_name().to_string(),
                slot: item_slot_for(weapon),
                active,
                count,
            })
        })
        .collect()
}

fn join_players(radar_state: &mut RadarState, owned_weapons: &[OwnedWeapon]) {
    for player in radar_state.players.iter_mut() {
        let pawn = radar_state
            .player_pawns
            .iter()
            .find(|pawn| pawn.controller_entity_id == Some(player.controller_entity_id));

        if let Some(pawn) = pawn {
            player.player_health = pawn.player_health;
        }

        if let Some(weapon) = pawn.and_then(|pawn| WeaponId::from_id(pawn.weapon)) {
            player.weapon_slug = weapon.name().to_lowercase();
            player.weapon_name = weapon.display_name().to_string();
        }

        let items = carried_items(player, owned_weapons);
        player.items = items;
    }
}

impl RadarGenerator for CS2RadarGenerator {
    fn generate_state(&mut self) -> anyhow::Result<RadarState> {
        self.states.invalidate_states();

        let current_map = self.states.resolve::<StateCurrentMap>(())?;
        let mut radar_state = RadarState {
            player_pawns: Vec::with_capacity(16),
            world_name: current_map
                .current_map
                .as_deref()
                .unwrap_or("<empty>")
                .to_string(),

            planted_c4: None,
            c4_entities: Default::default(),

            players: Vec::with_capacity(10),
            dropped_weapons: Vec::new(),
            grenades: Vec::new(),

            local_controller_entity_id: self.resolve_local_controller_id()?,
        };

        let mut owned_weapons: Vec<OwnedWeapon> = Vec::with_capacity(128);

        self.scan_entities(&mut radar_state, &mut owned_weapons)?;
        join_players(&mut radar_state, &owned_weapons);

        Ok(radar_state)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn player() -> RadarPlayer {
        RadarPlayer {
            controller_entity_id: 10,
            pawn_entity_id: Some(20),
            player_name: "tester".to_string(),
            team_id: 3,
            player_health: 100,
            is_alive: true,
            weapon_slug: "ak47".to_string(),
            weapon_name: "AK-47".to_string(),
            money: 0,
            items: Vec::new(),
        }
    }

    #[test]
    fn item_slots_match_the_inventory_lanes() {
        assert!(matches!(item_slot_for(WeaponId::C4), RadarItemSlot::Bomb));
        assert!(matches!(
            item_slot_for(WeaponId::Taser),
            RadarItemSlot::Taser
        ));
        assert!(matches!(
            item_slot_for(WeaponId::Ak47),
            RadarItemSlot::Primary
        ));
        assert!(matches!(
            item_slot_for(WeaponId::AWP),
            RadarItemSlot::Primary
        ));
        assert!(matches!(
            item_slot_for(WeaponId::M249),
            RadarItemSlot::Primary
        ));
        assert!(matches!(
            item_slot_for(WeaponId::Glock),
            RadarItemSlot::Secondary
        ));
        assert!(matches!(
            item_slot_for(WeaponId::USPS),
            RadarItemSlot::Secondary
        ));
        assert!(matches!(
            item_slot_for(WeaponId::Elite),
            RadarItemSlot::Secondary
        ));
        assert!(matches!(
            item_slot_for(WeaponId::Flashbang),
            RadarItemSlot::Grenade
        ));
        assert!(matches!(
            item_slot_for(WeaponId::Knife),
            RadarItemSlot::Knife
        ));
        assert!(matches!(
            item_slot_for(WeaponId::Healthshot),
            RadarItemSlot::Other
        ));
    }

    #[test]
    fn class_detection_matches_guns_and_grenades() {
        assert!(is_dropped_weapon_class("C_WeaponAK47"));
        assert!(is_dropped_weapon_class("C_SmokeGrenade"));
        assert!(!is_dropped_weapon_class("C_CSPlayerPawn"));

        assert!(matches!(
            grenade_kind_for_class("C_Inferno"),
            Some(RadarGrenadeKind::Inferno)
        ));
        assert!(matches!(
            grenade_kind_for_class("C_HEGrenadeProjectile"),
            Some(RadarGrenadeKind::He)
        ));
        assert!(grenade_kind_for_class("C_CSPlayerPawn").is_none());
    }

    #[test]
    fn carried_items_aggregate_by_definition_and_mark_the_active_one() {
        let player = player();
        let owned = vec![
            OwnedWeapon {
                owner_entity_id: 20,
                weapon_id: WeaponId::Ak47,
            },
            OwnedWeapon {
                owner_entity_id: 20,
                weapon_id: WeaponId::Flashbang,
            },
            OwnedWeapon {
                owner_entity_id: 20,
                weapon_id: WeaponId::Flashbang,
            },
            OwnedWeapon {
                owner_entity_id: 10,
                weapon_id: WeaponId::C4,
            },
            OwnedWeapon {
                owner_entity_id: 99,
                weapon_id: WeaponId::Glock,
            },
        ];

        let items = carried_items(&player, &owned);
        assert_eq!(items.len(), 3);

        let ak = items.iter().find(|item| item.slug == "ak47").unwrap();
        assert_eq!(ak.count, 1);
        assert!(ak.active);
        assert!(matches!(ak.slot, RadarItemSlot::Primary));

        let flash = items.iter().find(|item| item.slug == "flashbang").unwrap();
        assert_eq!(flash.count, 2);
        assert!(!flash.active);

        let bomb = items.iter().find(|item| item.slug == "c4").unwrap();
        assert!(matches!(bomb.slot, RadarItemSlot::Bomb));
    }
}
