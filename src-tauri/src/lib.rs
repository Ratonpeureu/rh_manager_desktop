use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, State, WebviewUrl, WebviewWindowBuilder, WindowEvent,
};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};
use tauri_plugin_window_state::StateFlags;

struct AppState {
    close_to_tray: AtomicBool,
    window_counter: AtomicU32,
}

fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
}

#[tauri::command]
fn app_version(app: AppHandle) -> String {
    app.package_info().version.to_string()
}

#[tauri::command]
fn set_close_to_tray(state: State<AppState>, enabled: bool) {
    state.close_to_tray.store(enabled, Ordering::Relaxed);
}

#[tauri::command]
fn toggle_devtools(window: tauri::WebviewWindow) {
    if window.is_devtools_open() {
        window.close_devtools();
    } else {
        window.open_devtools();
    }
}

#[tauri::command]
fn set_tray_badge(app: AppHandle, unread: u32) {
    if let Some(tray) = app.tray_by_id("main") {
        let tip = if unread > 0 {
            format!("RH Manager — {} non lue(s)", unread)
        } else {
            "RH Manager".to_string()
        };
        let _ = tray.set_tooltip(Some(tip));
    }
}

/// Ouvre une nouvelle fenêtre (chemin déjà encodé côté JS avec encodeURIComponent).
#[tauri::command]
fn open_window(app: AppHandle, state: State<AppState>, path: String) -> Result<(), String> {
    let n = state.window_counter.fetch_add(1, Ordering::Relaxed) + 1;
    let label = format!("win-{}", n);
    let url = format!("index.html?open={}", path);
    WebviewWindowBuilder::new(&app, &label, WebviewUrl::App(url.into()))
        .title("RH Manager")
        .inner_size(1280.0, 820.0)
        .min_inner_size(900.0, 600.0)
        .decorations(false)
        .disable_drag_drop_handler()
        .build()
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let shortcut = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyR);

    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            show_main(app);
        }))
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(StateFlags::all() - StateFlags::DECORATIONS - StateFlags::VISIBLE)
                .build(),
        )
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(move |app, sc, event| {
                    if sc == &shortcut && event.state() == ShortcutState::Pressed {
                        show_main(app);
                    }
                })
                .build(),
        )
        .manage(AppState {
            close_to_tray: AtomicBool::new(false),
            window_counter: AtomicU32::new(0),
        })
        .invoke_handler(tauri::generate_handler![
            app_version,
            set_close_to_tray,
            toggle_devtools,
            set_tray_badge,
            open_window
        ])
        .setup(move |app| {
            // Raccourci global : Ctrl+Alt+R → ramène l'application au premier plan
            let _ = app.global_shortcut().register(shortcut);

            // Icône de zone de notification
            let open = MenuItem::with_id(app, "open", "Ouvrir RH Manager", true, None::<&str>)?;
            let pointage = MenuItem::with_id(app, "pointage", "Pointage", true, None::<&str>)?;
            let notifs = MenuItem::with_id(app, "notifications", "Notifications", true, None::<&str>)?;
            let sep = PredefinedMenuItem::separator(app)?;
            let quit = MenuItem::with_id(app, "quit", "Quitter", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open, &pointage, &notifs, &sep, &quit])?;

            TrayIconBuilder::with_id("main")
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip("RH Manager")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "open" => show_main(app),
                    "pointage" => {
                        show_main(app);
                        let _ = app.emit("desktop:navigate", "/app/pointage");
                    }
                    "notifications" => {
                        show_main(app);
                        let _ = app.emit("desktop:navigate", "/app/notifications");
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        show_main(tray.app_handle());
                    }
                })
                .build(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                if window.label() == "main" {
                    let state = window.app_handle().state::<AppState>();
                    if state.close_to_tray.load(Ordering::Relaxed) {
                        api.prevent_close();
                        let _ = window.hide();
                    }
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("erreur au lancement de RH Manager Desktop");
}