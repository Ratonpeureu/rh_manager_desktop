#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::net::{SocketAddr, TcpStream};
use std::sync::Mutex;
use std::time::{Duration, Instant};
use tauri::{Manager, RunEvent};
use tauri_plugin_shell::{process::CommandChild, ShellExt};

const SIDECAR_PORT: u16 = 8089;

struct SidecarState(Mutex<Option<CommandChild>>);

fn wait_for_port(port: u16, timeout: Duration) -> bool {
    let addr: SocketAddr = format!("127.0.0.1:{}", port).parse().unwrap();
    let start = Instant::now();
    while start.elapsed() < timeout {
        if TcpStream::connect_timeout(&addr, Duration::from_millis(300)).is_ok() {
            return true;
        }
        std::thread::sleep(Duration::from_millis(200));
    }
    false
}

fn main() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            // 1. Lance le sidecar
            let sidecar = app
                .shell()
                .sidecar("sidecar")
                .expect("sidecar introuvable")
                .args(["--port", &SIDECAR_PORT.to_string()]);

            let (_rx, child) = sidecar.spawn().expect("échec du lancement du sidecar");
            app.manage(SidecarState(Mutex::new(Some(child))));

            // 2. Attend que le port soit ouvert (max 15s)
            let ready = wait_for_port(SIDECAR_PORT, Duration::from_secs(15));
            if !ready {
                eprintln!("[Tauri] Sidecar non disponible après 15s");
            }

            // 3. Navigue la WebView vers le sidecar
            let url = format!("http://127.0.0.1:{}", SIDECAR_PORT);
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.navigate(url.parse().unwrap());
            }

            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("erreur de build Tauri");

    app.run(|app_handle, event| {
        if let RunEvent::ExitRequested { .. } = event {
            if let Some(state) = app_handle.try_state::<SidecarState>() {
                if let Some(child) = state.0.lock().unwrap().take() {
                    let _ = child.kill();
                }
            }
        }
    });
}