//! Meridian POS desktop backend.
//!
//! The frontend talks to these commands through `@tauri-apps/api`'s `invoke()`.
//! A single `Mutex<sysinfo::System>` is managed by Tauri so telemetry calls share
//! one sampler instead of each spawning their own system snapshot.

mod db;

use std::sync::Mutex;

use serde::Serialize;
use sysinfo::{Disks, ProcessesToUpdate, System};
use tauri::State;
use tauri_plugin_opener::OpenerExt;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct TerminalInfo {
    host_name: String,
    os_name: String,
    kernel_version: String,
    cpu_model: String,
    cpu_cores: usize,
    cpu_usage: f32,
    memory_used_bytes: u64,
    memory_total_bytes: u64,
    memory_percent: f64,
    disk_total_bytes: u64,
    disk_available_bytes: u64,
    disk_percent: f64,
    uptime_seconds: u64,
    process_count: usize,
    app_version: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct ProcessInfo {
    pid: u32,
    name: String,
    cpu_usage: f32,
    memory_bytes: u64,
}

fn round(value: f64, places: u32) -> f64 {
    let factor = 10_f64.powi(places as i32);
    (value * factor).round() / factor
}

/// Read a fresh, consistent snapshot from the shared system sampler.
#[tauri::command]
fn terminal_info(system: State<'_, Mutex<System>>) -> TerminalInfo {
    let (cpu_usage, cpu_cores, cpu_model, memory_used, memory_total, uptime, process_count) = {
        // Scope the lock: nothing expensive happens while the sampler is held.
        let Ok(mut sys) = system.lock() else {
            // A poisoned lock still holds a usable snapshot; recover it.
            let poisoned = system.lock().unwrap_err().into_inner();
            return snapshot_from(&poisoned);
        };
        sys.refresh_cpu_all();
        sys.refresh_memory();
        let cpu_cores = sys.cpus().len();
        let cpu_model = sys
            .cpus()
            .first()
            .map(|cpu| cpu.brand().trim().to_string())
            .filter(|brand| !brand.is_empty())
            .unwrap_or_else(|| "Unknown processor".to_string());
        (
            sys.global_cpu_usage(),
            cpu_cores,
            cpu_model,
            sys.used_memory(),
            sys.total_memory(),
            System::uptime(),
            sys.processes().len(),
        )
    };

    let mut disk_total = 0_u64;
    let mut disk_available = 0_u64;
    let disks = Disks::new_with_refreshed_list();
    for disk in disks.list() {
        if disk.total_space() > 0 {
            disk_total += disk.total_space();
            disk_available += disk.available_space();
        }
    }

    TerminalInfo {
        host_name: System::host_name().unwrap_or_else(|| "meridian-terminal".to_string()),
        os_name: System::long_os_version()
            .or_else(System::os_version)
            .unwrap_or_else(|| "Unknown OS".to_string()),
        kernel_version: System::kernel_version().unwrap_or_default(),
        cpu_model,
        cpu_cores,
        cpu_usage: round(cpu_usage as f64, 1) as f32,
        memory_used_bytes: memory_used,
        memory_total_bytes: memory_total,
        memory_percent: if memory_total > 0 {
            round(memory_used as f64 / memory_total as f64 * 100.0, 1)
        } else {
            0.0
        },
        disk_total_bytes: disk_total,
        disk_available_bytes: disk_available,
        disk_percent: if disk_total > 0 {
            round((disk_total - disk_available) as f64 / disk_total as f64 * 100.0, 1)
        } else {
            0.0
        },
        uptime_seconds: uptime,
        process_count,
        app_version: env!("CARGO_PKG_VERSION").to_string(),
    }
}

fn snapshot_from(sys: &System) -> TerminalInfo {
    let memory_used = sys.used_memory();
    let memory_total = sys.total_memory();
    TerminalInfo {
        host_name: System::host_name().unwrap_or_default(),
        os_name: System::long_os_version().unwrap_or_default(),
        kernel_version: System::kernel_version().unwrap_or_default(),
        cpu_model: sys
            .cpus()
            .first()
            .map(|cpu| cpu.brand().trim().to_string())
            .unwrap_or_default(),
        cpu_cores: sys.cpus().len(),
        cpu_usage: round(sys.global_cpu_usage() as f64, 1) as f32,
        memory_used_bytes: memory_used,
        memory_total_bytes: memory_total,
        memory_percent: if memory_total > 0 {
            round(memory_used as f64 / memory_total as f64 * 100.0, 1)
        } else {
            0.0
        },
        disk_total_bytes: 0,
        disk_available_bytes: 0,
        disk_percent: 0.0,
        uptime_seconds: System::uptime(),
        process_count: sys.processes().len(),
        app_version: env!("CARGO_PKG_VERSION").to_string(),
    }
}

/// Force a refresh, then return the same shape as `terminal_info`.
#[tauri::command]
fn refresh_telemetry(system: State<'_, Mutex<System>>) -> TerminalInfo {
    if let Ok(mut sys) = system.lock() {
        sys.refresh_memory();
        sys.refresh_cpu_all();
    }
    terminal_info(system)
}

#[tauri::command]
fn top_processes(system: State<'_, Mutex<System>>, limit: usize) -> Vec<ProcessInfo> {
    let Ok(mut sys) = system.lock() else {
        return Vec::new();
    };
    sys.refresh_processes(ProcessesToUpdate::All, true);

    let mut processes: Vec<ProcessInfo> = sys
        .processes()
        .values()
        .map(|process| ProcessInfo {
            pid: process.pid().as_u32(),
            name: process.name().to_string_lossy().to_string(),
            cpu_usage: round(process.cpu_usage() as f64, 1) as f32,
            memory_bytes: process.memory(),
        })
        .collect();

    processes.sort_by(|a, b| {
        b.cpu_usage
            .total_cmp(&a.cpu_usage)
            .then_with(|| b.memory_bytes.cmp(&a.memory_bytes))
    });
    processes.truncate(limit.min(25));
    processes
}

/// Used by Settings → "Open documentation" instead of exposing shell access
/// to the webview directly.
#[tauri::command]
fn open_link(app: tauri::AppHandle, url: String) -> Result<(), String> {
    if !url.starts_with("https://") {
        return Err("Only HTTPS links can be opened".to_string());
    }
    app.opener()
        .open_url(url, None::<&str>)
        .map_err(|error| error.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let sampler = Mutex::new(System::new_all());

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(sampler)
        .invoke_handler(tauri::generate_handler![
            terminal_info,
            refresh_telemetry,
            top_processes,
            open_link,
            db::load_state,
            db::save_state,
            db::database_location,
            db::load_mpesa_credentials,
            db::save_mpesa_credentials,
            db::load_display_currency,
            db::save_display_currency
        ])
        .run(tauri::generate_context!())
        .expect("error while running Meridian POS");
}
