//! Android: `serialport` is not used. Relay/GPIO should go through a future Kotlin plugin (e.g. zcApi).
//! This stub keeps `native_bridge` compiling and records the selected factory.

use std::sync::Mutex;

pub struct HardwareState {
    pub factory: String,
}

impl Default for HardwareState {
    fn default() -> Self {
        Self {
            factory: "YJJ-2".into(),
        }
    }
}

#[tauri::command]
pub fn native_bridge(message: String, state: tauri::State<'_, Mutex<HardwareState>>) -> Result<(), String> {
    let mut hw = state.lock().map_err(|e| e.to_string())?;
    let msg = message.trim();
    match msg {
        "YJJ-1" | "YJJ-2" | "YJJ-3" => {
            hw.factory = msg.to_string();
            Ok(())
        }
        "AllOff" | "RedOn" | "OrangeOn" | "YellowOn" | "BlueOn" => Err(
            "Android APK: serial/GPIO not implemented in Rust. Add Kotlin + JNI or Tauri plugin (see Flutter MainActivity zcApi)."
                .into(),
        ),
        _ if msg.is_empty() => Ok(()),
        _ => Err(format!("unsupported native message: {msg}")),
    }
}

#[tauri::command]
pub fn serial_port_available() -> bool {
    false
}
