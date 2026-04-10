//! Platform-specific hardware bridge (serial on desktop Linux/macOS/Windows; stub on Android until JNI/plugin).

#[cfg(not(target_os = "android"))]
mod desk;
#[cfg(not(target_os = "android"))]
pub use desk::{native_bridge, serial_port_available, HardwareState};

#[cfg(target_os = "android")]
mod mobile;
#[cfg(target_os = "android")]
pub use mobile::{native_bridge, serial_port_available, HardwareState};
