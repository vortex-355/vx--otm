// Precision Fix — Tauri main entry point
// Launches the FastAPI sidecar backend and opens the WebView pointing to the React build.

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::Manager;
use tauri_plugin_shell::ShellExt;
use tauri_plugin_shell::process::CommandEvent;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            // Spawn the embedded Python FastAPI backend as a sidecar
            let sidecar_command = app
                .shell()
                .sidecar("precision-backend")
                .expect("failed to find precision-backend sidecar");

            let (mut rx, _child) = sidecar_command
                .spawn()
                .expect("failed to spawn sidecar");

            // Drain stdout/stderr so the process doesn't block
            tauri::async_runtime::spawn(async move {
                while let Some(event) = rx.recv().await {
                    if let CommandEvent::Stdout(line) = event {
                        println!("[backend] {}", String::from_utf8_lossy(&line));
                    }
                }
            });

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
