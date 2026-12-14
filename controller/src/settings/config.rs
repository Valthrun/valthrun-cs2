use std::{
    collections::{
        BTreeMap,
        BTreeSet,
        HashMap,
    },
    fs::File,
    io::{
        BufWriter,
        ErrorKind,
        Write,
    },
    path::{
        Path,
        PathBuf,
    },
    sync::atomic::{
        AtomicUsize,
        Ordering,
    },
};

use anyhow::Context;
use imgui::Key;
use serde::{
    Deserialize,
    Serialize,
};
use serde_with::with_prefix;
use utils_state::{
    State,
    StateCacheType,
};

use super::{
    Color,
    EspConfig,
    EspPlayerSettings,
    EspSelector,
    HotKey,
};

fn bool_true() -> bool {
    true
}
fn bool_false() -> bool {
    false
}
fn default_u32<const V: u32>() -> u32 {
    V
}
fn default_state_interval_ms() -> u32 {
    8
}
fn default_usize<const V: usize>() -> usize {
    V
}
fn default_f32<const N: usize, const D: usize>() -> f32 {
    N as f32 / D as f32
}
fn default_color<const R: u8, const G: u8, const B: u8, const A: u8>() -> Color {
    Color::from_u8([R, G, B, A])
}

fn default_key_settings() -> HotKey {
    Key::Pause.into()
}
fn default_key_trigger_bot() -> Option<HotKey> {
    Some(Key::MouseMiddle.into())
}
fn default_key_none() -> Option<HotKey> {
    None
}

fn default_esp_mode() -> KeyToggleMode {
    KeyToggleMode::AlwaysOn
}

fn default_trigger_bot_mode() -> KeyToggleMode {
    KeyToggleMode::Trigger
}

fn default_esp_configs() -> BTreeMap<String, EspConfig> {
    let mut result: BTreeMap<String, EspConfig> = Default::default();
    result.insert(
        "player.enemy".to_string(),
        EspConfig::Player(EspPlayerSettings::new(&EspSelector::PlayerTeam {
            enemy: true,
        })),
    );
    result
}

fn default_esp_configs_enabled() -> BTreeMap<String, bool> {
    let mut result: BTreeMap<String, bool> = Default::default();
    result.insert("player.enemy".to_string(), true);
    result
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, PartialOrd)]
pub enum KeyToggleMode {
    AlwaysOn,
    Toggle,
    Trigger,
    TriggerInverted,
    Off,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum GrenadeType {
    Smoke,
    Molotov,
    Flashbang,
    Explosive,
}

impl GrenadeType {
    pub fn display_name(&self) -> &'static str {
        match self {
            Self::Smoke => "Smoke",
            Self::Molotov => "Molotov",
            Self::Flashbang => "Flashbang",
            Self::Explosive => "Explosive",
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum GrenadeSortOrder {
    Alphabetical,
    AlphabeticalReverse,
}

impl GrenadeSortOrder {
    pub fn default() -> Self {
        Self::Alphabetical
    }

    pub fn sort(&self, values: &mut Vec<&GrenadeSpotInfo>) {
        match self {
            Self::Alphabetical => {
                values.sort_unstable_by(|a, b| a.name.cmp(&b.name));
            }
            Self::AlphabeticalReverse => {
                values.sort_unstable_by(|a, b| b.name.cmp(&a.name));
            }
        }
    }
}

static GRENADE_SPOT_ID_INDEX: AtomicUsize = AtomicUsize::new(1);
#[derive(Default, Debug, Clone, Serialize, Deserialize)]
pub struct GrenadeSpotInfo {
    #[serde(skip, default = "GrenadeSpotInfo::new_id")]
    pub id: usize,
    pub grenade_types: Vec<GrenadeType>,

    pub name: String,
    pub description: String,

    /// The eye position of the player
    pub eye_position: [f32; 3],
    pub eye_direction: [f32; 2],
}
impl GrenadeSpotInfo {
    pub fn new_id() -> usize {
        GRENADE_SPOT_ID_INDEX.fetch_add(1, Ordering::Relaxed)
    }
}
#[derive(Clone, Deserialize, Serialize)]
pub struct GrenadeSettings {
    #[serde(default = "bool_true")]
    pub active: bool,

    #[serde(default = "GrenadeSortOrder::default")]
    pub ui_sort_order: GrenadeSortOrder,

    #[serde(default = "default_f32::<150, 1>")]
    pub circle_distance: f32,

    #[serde(default = "default_f32::<20, 1>")]
    pub circle_radius: f32,

    #[serde(default = "default_usize::<32>")]
    pub circle_segments: usize,

    #[serde(default = "default_f32::<1, 10>")]
    pub angle_threshold_yaw: f32,

    #[serde(default = "default_f32::<5, 10>")]
    pub angle_threshold_pitch: f32,

    #[serde(default = "default_color::<255, 255, 255, 255>")]
    pub color_position: Color,

    #[serde(default = "default_color::<0, 255, 0, 255>")]
    pub color_position_active: Color,

    #[serde(default = "default_color::<255, 0, 0, 255>")]
    pub color_angle: Color,

    #[serde(default = "default_color::<0, 255, 0, 255>")]
    pub color_angle_active: Color,

    #[serde(default)]
    pub map_spots: HashMap<String, Vec<GrenadeSpotInfo>>,

    #[serde(default = "bool_true")]
    pub grenade_background: bool,
}

with_prefix!(serde_prefix_grenade_helper "grenade_helper");

pub const AIM_ASSIST_RECOIL_MIN_BULLETS_MAX: u32 = 20;

#[derive(Clone, Deserialize, Serialize)]
pub struct AppSettings {
    #[serde(default = "default_key_settings")]
    pub key_settings: HotKey,

    #[serde(default = "bool_false")]
    pub key_settings_ignore_insert_warning: bool,

    #[serde(default = "default_esp_mode")]
    pub esp_mode: KeyToggleMode,

    #[serde(default = "default_key_none")]
    pub esp_toggle: Option<HotKey>,

    #[serde(default = "default_esp_configs")]
    pub esp_settings: BTreeMap<String, EspConfig>,

    #[serde(default = "default_esp_configs_enabled")]
    pub esp_settings_enabled: BTreeMap<String, bool>,

    #[serde(default = "bool_true")]
    pub bomb_timer: bool,

    #[serde(default = "bool_true")]
    pub bomb_label: bool,

    #[serde(default = "bool_false")]
    pub spectators_list: bool,

    #[serde(default = "bool_true")]
    pub valthrun_watermark: bool,

    #[serde(default = "default_trigger_bot_mode")]
    pub trigger_bot_mode: KeyToggleMode,

    #[serde(default = "default_key_trigger_bot")]
    pub key_trigger_bot: Option<HotKey>,

    #[serde(default = "bool_true")]
    pub trigger_bot_team_check: bool,

    #[serde(default = "default_u32::<10>")]
    pub trigger_bot_delay_min: u32,

    #[serde(default = "default_u32::<20>")]
    pub trigger_bot_delay_max: u32,

    #[serde(default = "default_u32::<400>")]
    pub trigger_bot_shot_duration: u32,

    #[serde(default = "bool_false")]
    pub trigger_bot_check_target_after_delay: bool,

    #[serde(default = "bool_false")]
    pub aim_assist_recoil: bool,

    #[serde(default = "default_u32::<1>")]
    pub aim_assist_recoil_min_bullets: u32,

    #[serde(default = "bool_true")]
    pub hide_overlay_from_screen_capture: bool,

    #[serde(default = "bool_false")]
    pub render_debug_window: bool,

    #[serde(default = "bool_false")]
    pub vsync: bool,

    #[serde(default)]
    pub fps_limit: u32,

    #[serde(default = "default_state_interval_ms")]
    pub state_interval_ms: u32,

    #[serde(default = "bool_true")]
    pub metrics: bool,

    #[serde(default)]
    pub web_radar_url: Option<String>,

    #[serde(default = "bool_false")]
    pub web_radar_advanced_settings: bool,

    #[serde(default = "bool_true")]
    pub sniper_crosshair: bool,

    #[serde(flatten, with = "serde_prefix_grenade_helper")]
    pub grenade_helper: GrenadeSettings,

    #[serde(default)]
    pub imgui: Option<String>,
}

impl State for AppSettings {
    type Parameter = ();

    fn cache_type() -> StateCacheType {
        StateCacheType::Persistent
    }
}

pub fn get_settings_path() -> anyhow::Result<PathBuf> {
    let exe_file = std::env::current_exe().context("missing current exe path")?;
    let base_dir = exe_file.parent().context("could not get exe directory")?;

    Ok(base_dir.join("config.yaml"))
}

fn top_level_keys(value: &serde_yaml::Value) -> Option<BTreeSet<String>> {
    let serde_yaml::Value::Mapping(mapping) = value else {
        return None;
    };

    Some(
        mapping
            .keys()
            .filter_map(|key| key.as_str().map(str::to_owned))
            .collect(),
    )
}

// Compare keys rather than text: map_spots is a HashMap with a per process order.
fn config_is_outdated(raw: &str, settings: &AppSettings) -> bool {
    let file = serde_yaml::from_str::<serde_yaml::Value>(raw)
        .ok()
        .as_ref()
        .and_then(top_level_keys);
    let current = serde_yaml::to_value(settings)
        .ok()
        .as_ref()
        .and_then(top_level_keys);

    match (file, current) {
        (Some(file), Some(current)) => file != current,
        _ => true,
    }
}

pub fn load_app_settings() -> anyhow::Result<AppSettings> {
    let config_path = get_settings_path()?;

    let raw = match std::fs::read_to_string(&config_path) {
        Ok(raw) => raw,
        Err(error) if error.kind() == ErrorKind::NotFound => {
            log::info!(
                "App config file {} does not exist.",
                config_path.to_string_lossy()
            );
            log::info!("Using default config.");

            let config: AppSettings =
                serde_yaml::from_str("").context("failed to parse empty config")?;

            return Ok(config);
        }
        Err(error) => {
            return Err(error).with_context(|| {
                format!(
                    "failed to open app config at {}",
                    config_path.to_string_lossy()
                )
            })
        }
    };

    let config: AppSettings = serde_yaml::from_str(&raw).context("failed to parse app config")?;

    if config_is_outdated(&raw, &config) {
        match save_app_settings(&config) {
            Ok(()) => log::info!(
                "Updated the app config at {} to the current schema",
                config_path.to_string_lossy()
            ),
            Err(error) => log::warn!("Failed to update the app config: {}", error),
        }
    }

    log::info!("Loaded app config from {}", config_path.to_string_lossy());
    Ok(config)
}

pub fn save_app_settings(settings: &AppSettings) -> anyhow::Result<()> {
    save_app_settings_to(&get_settings_path()?, settings)
}

fn save_app_settings_to(config_path: &Path, settings: &AppSettings) -> anyhow::Result<()> {
    let temp_path = config_path.with_extension("yaml.tmp");

    let config = File::options()
        .create(true)
        .truncate(true)
        .write(true)
        .open(&temp_path)
        .with_context(|| {
            format!(
                "failed to open app config at {}",
                temp_path.to_string_lossy()
            )
        })?;
    let mut config = BufWriter::new(config);

    serde_yaml::to_writer(&mut config, settings).context("failed to serialize config")?;
    config.flush().context("failed to flush app config")?;
    drop(config);

    if let Err(error) = std::fs::rename(&temp_path, config_path) {
        let _ = std::fs::remove_file(&temp_path);
        return Err(error).with_context(|| {
            format!(
                "failed to replace app config at {}",
                config_path.to_string_lossy()
            )
        });
    }

    log::debug!("Saved app config.");
    Ok(())
}

#[cfg(test)]
mod test {
    use obfstr::obfstr;

    use super::{
        config_is_outdated,
        save_app_settings_to,
        AppSettings,
    };

    #[test]
    fn config_without_vsync_still_loads() {
        let settings: AppSettings = serde_yaml::from_str("").unwrap();
        assert!(!settings.vsync);

        let settings: AppSettings = serde_yaml::from_str("vsync: true").unwrap();
        assert!(settings.vsync);
    }

    #[test]
    fn config_without_fps_limit_defaults_to_unlimited() {
        let settings: AppSettings = serde_yaml::from_str("").unwrap();
        assert_eq!(settings.fps_limit, 0);

        let settings: AppSettings = serde_yaml::from_str("fps_limit: 144").unwrap();
        assert_eq!(settings.fps_limit, 144);
    }

    #[test]
    fn config_without_state_interval_defaults_to_8ms() {
        let settings: AppSettings = serde_yaml::from_str("").unwrap();
        assert_eq!(settings.state_interval_ms, 8);

        let settings: AppSettings = serde_yaml::from_str("state_interval_ms: 0").unwrap();
        assert_eq!(settings.state_interval_ms, 0);
    }

    #[test]
    fn a_config_with_unknown_keys_still_loads_and_is_outdated() {
        let defaults: AppSettings = serde_yaml::from_str("").unwrap();
        let current = serde_yaml::to_string(&defaults).unwrap();
        assert!(!config_is_outdated(&current, &defaults));
        assert!(config_is_outdated("", &defaults));

        let legacy = format!("{current}unknown_option: 1\n");
        let settings: AppSettings = serde_yaml::from_str(&legacy).unwrap();
        assert!(config_is_outdated(&legacy, &settings));
    }

    #[test]
    fn a_saved_config_reads_back_and_leaves_no_temp_file() {
        let dir = std::env::temp_dir().join(obfstr!("valthrun-config-test"));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();

        let settings: AppSettings = serde_yaml::from_str("").unwrap();
        let path = dir.join("config.yaml");
        save_app_settings_to(&path, &settings).unwrap();

        let raw = std::fs::read_to_string(&path).unwrap();
        let loaded: AppSettings = serde_yaml::from_str(&raw).unwrap();
        assert!(!config_is_outdated(&raw, &loaded));
        assert!(!path.with_extension("yaml.tmp").exists());

        let _ = std::fs::remove_dir_all(&dir);
    }
}
