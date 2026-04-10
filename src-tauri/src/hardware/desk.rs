//! Serial relay on hosts that expose `/dev/ttyS*` (Linux industrial boards, etc.).

use serialport::SerialPort;
use std::io::Write;
use std::sync::Mutex;
use std::time::Duration;

pub struct HardwareState {
    pub factory: String,
    port: Option<Box<dyn SerialPort>>,
}

impl Default for HardwareState {
    fn default() -> Self {
        Self {
            factory: "YJJ-2".into(),
            port: None,
        }
    }
}

fn hex_to_bytes(hex: &str) -> Result<Vec<u8>, String> {
    let s: String = hex.chars().filter(|c| !c.is_whitespace()).collect();
    if s.len() % 2 != 0 {
        return Err("invalid hex length".into());
    }
    (0..s.len())
        .step_by(2)
        .map(|i| u8::from_str_radix(&s[i..i + 2], 16).map_err(|e| e.to_string()))
        .collect()
}

fn yjj1_commands() -> std::collections::HashMap<u8, (&'static str, &'static str)> {
    use std::collections::HashMap;
    let mut m = HashMap::new();
    m.insert(1, ("010600000001480A", "01060000000089CA"));
    m.insert(2, ("01060001000119CA", "010600010000D80A"));
    m.insert(3, ("010600020001E9CA", "010600020000A80A"));
    m.insert(4, ("010600030001B80A", "010600030000F9CA"));
    m
}

fn yjj2_commands() -> std::collections::HashMap<u8, (&'static str, &'static str)> {
    use std::collections::HashMap;
    let mut m = HashMap::new();
    m.insert(1, ("10020300433501100374", "10020300433301100372"));
    m.insert(2, ("10020300433502100377", "10020300433302100371"));
    m.insert(3, ("10020300433503100376", "10020300433303100370"));
    m.insert(4, ("10020300433504100371", "10020300433304100377"));
    m
}

fn relay_index_from_command(cmd: &str) -> Option<u8> {
    match cmd {
        "RedOn" => Some(1),
        "OrangeOn" => Some(2),
        "YellowOn" => Some(3),
        "BlueOn" => Some(4),
        _ => None,
    }
}

impl HardwareState {
    fn close_port(&mut self) {
        self.port = None;
    }

    fn port_path_and_baud(factory: &str) -> Option<(&'static str, u32)> {
        match factory {
            "YJJ-1" => Some(("/dev/ttyS4", 38400)),
            "YJJ-2" => Some(("/dev/ttyS0", 19200)),
            _ => None,
        }
    }

    fn open_port_for_factory(&mut self, factory: &str) -> Result<(), String> {
        self.close_port();
        let Some((path, baud)) = Self::port_path_and_baud(factory) else {
            return Ok(());
        };
        let port = serialport::new(path, baud)
            .data_bits(serialport::DataBits::Eight)
            .parity(serialport::Parity::None)
            .stop_bits(serialport::StopBits::One)
            .timeout(Duration::from_millis(800))
            .open()
            .map_err(|e| format!("open {path}: {e}"))?;
        self.port = Some(port);
        Ok(())
    }

    fn send_hex(&mut self, hex: &str) -> Result<(), String> {
        let bytes = hex_to_bytes(hex)?;
        let port = self
            .port
            .as_mut()
            .ok_or_else(|| "serial port not open".to_string())?;
        port.write_all(&bytes)
            .map_err(|e| format!("write: {e}"))?;
        port.flush().map_err(|e| format!("flush: {e}"))?;
        Ok(())
    }

    fn set_factory(&mut self, factory: &str) -> Result<(), String> {
        if factory != "YJJ-1" && factory != "YJJ-2" && factory != "YJJ-3" {
            return Err(format!("unknown factory: {factory}"));
        }
        self.factory = factory.to_string();
        if factory == "YJJ-3" {
            self.close_port();
            return Ok(());
        }
        self.open_port_for_factory(factory)
    }

    fn ensure_serial_for_factory(&mut self) -> Result<(), String> {
        if self.factory == "YJJ-3" {
            return Ok(());
        }
        if Self::port_path_and_baud(&self.factory).is_none() {
            return Err("factory not set".into());
        }
        if self.port.is_some() {
            return Ok(());
        }
        self.open_port_for_factory(&self.factory)
    }

    fn handle_all_off(&mut self) -> Result<(), String> {
        match self.factory.as_str() {
            "YJJ-1" | "YJJ-2" => {
                self.ensure_serial_for_factory()?;
                match self.factory.as_str() {
                    "YJJ-1" => self.send_hex("010600340000C804"),
                    "YJJ-2" => self.send_hex("10020300433300100373"),
                    _ => unreachable!(),
                }
            }
            "YJJ-3" => Err("YJJ-3 GPIO: use Android native plugin (zcApi)".into()),
            _ => Err("factory not set".into()),
        }
    }

    fn handle_relay_on(&mut self, cmd: &str) -> Result<(), String> {
        let relay = relay_index_from_command(cmd).ok_or("unknown relay command")?;
        self.ensure_serial_for_factory()?;
        let factory = self.factory.clone();
        match factory.as_str() {
            "YJJ-3" => Err("YJJ-3 GPIO: use Android native plugin (zcApi)".into()),
            "YJJ-1" => {
                let map = yjj1_commands();
                let hex = map
                    .get(&relay)
                    .map(|(on, _)| *on)
                    .ok_or("no command for relay")?;
                std::thread::sleep(Duration::from_millis(200));
                self.send_hex(hex)?;
            }
            "YJJ-2" => {
                let map = yjj2_commands();
                let hex = map
                    .get(&relay)
                    .map(|(on, _)| *on)
                    .ok_or("no command for relay")?;
                std::thread::sleep(Duration::from_millis(200));
                self.send_hex(hex)?;
                let path = "/dev/ttyS0".to_string();
                std::thread::spawn(move || {
                    std::thread::sleep(Duration::from_millis(1000));
                    if let Ok(mut p) = serialport::new(&path, 19200)
                        .data_bits(serialport::DataBits::Eight)
                        .parity(serialport::Parity::None)
                        .stop_bits(serialport::StopBits::One)
                        .timeout(Duration::from_millis(500))
                        .open()
                    {
                        if let Ok(b) = hex_to_bytes("10020300433505100370") {
                            let _ = p.write_all(&b);
                            let _ = p.flush();
                        }
                        std::thread::sleep(Duration::from_millis(5000));
                        if let Ok(b) = hex_to_bytes("10020300433305100376") {
                            let _ = p.write_all(&b);
                            let _ = p.flush();
                        }
                    }
                });
            }
            _ => return Err("factory not set".into()),
        }
        Ok(())
    }
}

#[tauri::command]
pub fn native_bridge(message: String, state: tauri::State<'_, Mutex<HardwareState>>) -> Result<(), String> {
    let mut hw = state.lock().map_err(|e| e.to_string())?;
    let msg = message.trim();
    match msg {
        "YJJ-1" | "YJJ-2" | "YJJ-3" => hw.set_factory(msg),
        "AllOff" => hw.handle_all_off(),
        "RedOn" | "OrangeOn" | "YellowOn" | "BlueOn" => hw.handle_relay_on(msg),
        _ if msg.is_empty() => Ok(()),
        _ => Err(format!("unsupported native message: {msg}")),
    }
}

#[tauri::command]
pub fn serial_port_available() -> bool {
    ["/dev/ttyS0", "/dev/ttyS4"]
        .iter()
        .any(|p| std::path::Path::new(p).exists())
}
