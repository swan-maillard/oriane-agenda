//! The shell: one window, the data file through `agenda-storage`, the copies, the updates.
mod webview;
mod zoom;

use agenda_storage::{default_dirs, read_import, safe_external_url, BackupFile, Storage, PRODUCT};
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tauri::{
    AppHandle, Emitter, Manager, State, WebviewUrl, WebviewWindow, WebviewWindowBuilder,
    WindowEvent,
};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;
use tauri_plugin_updater::{Update, UpdaterExt};
use tauri_plugin_window_state::{AppHandleExt, StateFlags, WindowExt};
use tokio::sync::oneshot;

const FLUSH_TIMEOUT: Duration = Duration::from_secs(5);
const FIRST_CHECK_DELAY: Duration = Duration::from_secs(30);
const CHECK_INTERVAL: Duration = Duration::from_secs(6 * 60 * 60);
const BEFORE_QUIT_EVENT: &str = "agenda:before-quit-request";
const UPDATE_READY_EVENT: &str = "agenda:update-ready";

/// The browser accelerators are off in release, and they took Ctrl +/-/0 with them: Rust zooms.
const ZOOM_KEYS: &str = "addEventListener('keydown', (e) => {
  if (!e.ctrlKey || e.altKey) return;
  const step = { '+': 0.1, '=': 0.1, '-': -0.1, '0': 0 }[e.key];
  if (step === undefined) return;
  e.preventDefault();
  window.__TAURI_INTERNALS__.invoke('zoom_step', { step });
}, true);";

fn window_flags() -> StateFlags {
    StateFlags::all() - StateFlags::VISIBLE
}

struct ReadyUpdate {
    version: String,
    update: Update,
    bytes: Vec<u8>,
}

struct Shell {
    storage: Arc<Storage>,
    quit_registered: AtomicBool,
    quit_done: Mutex<Option<oneshot::Sender<()>>>,
    closing: AtomicBool,
    update: Mutex<Option<ReadyUpdate>>,
}

type CmdResult<T> = Result<T, String>;

async fn blocking<T: Send + 'static>(
    f: impl FnOnce() -> CmdResult<T> + Send + 'static,
) -> CmdResult<T> {
    tauri::async_runtime::spawn_blocking(f)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn read_data(shell: State<'_, Shell>) -> CmdResult<Option<String>> {
    let s = shell.storage.clone();
    blocking(move || s.read_data()).await
}

#[tauri::command]
async fn write_data(shell: State<'_, Shell>, json: String) -> CmdResult<()> {
    let s = shell.storage.clone();
    blocking(move || s.write_data(&json)).await
}

#[tauri::command]
async fn list_backups(shell: State<'_, Shell>) -> CmdResult<Vec<BackupFile>> {
    let s = shell.storage.clone();
    blocking(move || s.list_backups()).await
}

#[tauri::command]
async fn write_backup(shell: State<'_, Shell>, name: String, json: String) -> CmdResult<()> {
    let s = shell.storage.clone();
    blocking(move || s.write_backup(&name, &json)).await
}

#[tauri::command]
async fn read_backup(shell: State<'_, Shell>, name: String) -> CmdResult<String> {
    let s = shell.storage.clone();
    blocking(move || s.read_backup(&name)).await
}

#[tauri::command]
fn backup_folder(shell: State<'_, Shell>) -> String {
    shell.storage.backup_folder().to_string_lossy().into_owned()
}

#[tauri::command]
async fn choose_backup_folder(
    app: AppHandle,
    window: WebviewWindow,
    shell: State<'_, Shell>,
) -> CmdResult<Option<String>> {
    let s = shell.storage.clone();
    blocking(move || {
        let picked = app
            .dialog()
            .file()
            .set_title("Choisir le dossier des sauvegardes")
            .set_directory(s.backup_folder())
            .set_parent(&window)
            .blocking_pick_folder();
        let Some(folder) = picked.and_then(|p| p.into_path().ok()) else {
            return Ok(None);
        };
        s.set_backup_folder(&folder)?;
        Ok(Some(folder.to_string_lossy().into_owned()))
    })
    .await
}

#[tauri::command]
async fn open_backup_folder(app: AppHandle, shell: State<'_, Shell>) -> CmdResult<()> {
    let folder = shell.storage.backup_folder();
    std::fs::create_dir_all(&folder).map_err(|e| e.to_string())?;
    app.opener()
        .open_path(folder.to_string_lossy(), None::<&str>)
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn import_file(app: AppHandle, window: WebviewWindow) -> CmdResult<Option<String>> {
    blocking(move || {
        let picked = app
            .dialog()
            .file()
            .set_title("Importer une sauvegarde")
            .add_filter("Sauvegarde (*.json)", &["json"])
            .set_parent(&window)
            .blocking_pick_file();
        match picked.and_then(|p| p.into_path().ok()) {
            Some(path) => read_import(&path).map(Some),
            None => Ok(None),
        }
    })
    .await
}

#[tauri::command]
fn open_external(app: AppHandle, url: String) -> CmdResult<()> {
    let url = safe_external_url(&url).ok_or("Adresse non autorisée")?;
    app.opener()
        .open_url(url, None::<&str>)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn zoom_step(window: WebviewWindow, step: f64) {
    webview::step_zoom(&window, step);
}

#[tauri::command]
fn before_quit_register(shell: State<'_, Shell>) {
    shell.quit_registered.store(true, Ordering::SeqCst);
}

#[tauri::command]
fn before_quit_done(shell: State<'_, Shell>) {
    if let Some(done) = shell.quit_done.lock().unwrap().take() {
        let _ = done.send(());
    }
}

#[tauri::command]
fn app_version(app: AppHandle) -> String {
    app.package_info().version.to_string()
}

#[tauri::command]
fn update_ready_version(shell: State<'_, Shell>) -> Option<String> {
    shell
        .update
        .lock()
        .unwrap()
        .as_ref()
        .map(|r| r.version.clone())
}

/// Saves first, then runs the installer, which quits the app and starts the new version.
#[tauri::command]
async fn restart_to_update(app: AppHandle, shell: State<'_, Shell>) -> CmdResult<()> {
    let Some(ready) = shell.update.lock().unwrap().take() else {
        return Ok(());
    };
    flush_before_close(&app).await;
    ready
        .update
        .install(ready.bytes)
        .map_err(|e| e.to_string())?;
    app.restart();
}

/// Waits for the page's last write (5 s at most), then for the storage's own write.
async fn flush_before_close(app: &AppHandle) {
    let shell = app.state::<Shell>();
    if shell.quit_registered.load(Ordering::SeqCst) {
        let (done, wait) = oneshot::channel();
        *shell.quit_done.lock().unwrap() = Some(done);
        if app.emit_to("main", BEFORE_QUIT_EVENT, ()).is_ok() {
            let _ = tokio::time::timeout(FLUSH_TIMEOUT, wait).await;
        }
    }
    let s = shell.storage.clone();
    let _ = tokio::time::timeout(
        FLUSH_TIMEOUT,
        tauri::async_runtime::spawn_blocking(move || s.flush()),
    )
    .await;
}

async fn check_update(app: &AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    if app.state::<Shell>().update.lock().unwrap().is_some() {
        return Ok(());
    }
    let Some(update) = app.updater()?.check().await? else {
        return Ok(());
    };
    let bytes = update.download(|_, _| {}, || {}).await?;
    let version = update.version.clone();
    *app.state::<Shell>().update.lock().unwrap() = Some(ReadyUpdate {
        version: version.clone(),
        update,
        bytes,
    });
    app.emit_to("main", UPDATE_READY_EVENT, version)?;
    Ok(())
}

/// First check 30 s after start, then every 6 h. Offline: logged, never shown.
fn start_updates(app: AppHandle) {
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(FIRST_CHECK_DELAY).await;
        loop {
            if let Err(e) = check_update(&app).await {
                eprintln!("mise à jour : {e}");
            }
            tokio::time::sleep(CHECK_INTERVAL).await;
        }
    });
}

/// Only the app's own pages load in the window; http(s) and mailto links go to the system.
fn is_app_url(url: &tauri::Url) -> bool {
    url.scheme() == "tauri"
        || url.host_str() == Some("tauri.localhost")
        || (cfg!(debug_assertions) && url.host_str() == Some("localhost"))
}

fn data_dirs(app: &AppHandle) -> tauri::Result<(PathBuf, PathBuf)> {
    // Same folders as the Electron version (%APPDATA% is Tauri's config_dir on Windows).
    let (mut data, mut backups) =
        default_dirs(&app.path().config_dir()?, &app.path().document_dir()?);
    if cfg!(debug_assertions) {
        // Tests only: a release build always uses the folders above.
        if let Some(dir) = std::env::var_os("AGENDA_USER_DATA") {
            data = dir.into();
        }
        if let Some(dir) = std::env::var_os("AGENDA_BACKUP_DIR") {
            backups = dir.into();
        }
    }
    Ok((data, backups))
}

fn open_window(app: &AppHandle) -> tauri::Result<()> {
    let opener = app.clone();
    let win = WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
        .title(PRODUCT)
        .inner_size(1200.0, 800.0)
        .min_inner_size(360.0, 560.0)
        .visible(false)
        // Same value as --color-background: no white flash before the first paint.
        .background_color(tauri::window::Color(0xff, 0xfd, 0xf5, 0xff))
        .zoom_hotkeys_enabled(true)
        // Release: no reload, print or back/forward shortcuts.
        .browser_accelerator_keys(cfg!(debug_assertions))
        .initialization_script(if cfg!(debug_assertions) {
            ""
        } else {
            ZOOM_KEYS
        })
        .on_navigation(move |url| {
            if is_app_url(url) {
                return true;
            }
            if let Some(safe) = safe_external_url(url.as_str()) {
                let _ = opener.opener().open_url(safe, None::<&str>);
            }
            false
        })
        .build()?;
    let _ = win.restore_state(window_flags());
    let saved_zoom = zoom::load(&app.path().app_config_dir()?);
    webview::setup(&win, saved_zoom, !cfg!(debug_assertions));
    win.show()
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(win) = app.get_webview_window("main") {
                let _ = win.unminimize();
                let _ = win.show();
                let _ = win.set_focus();
            }
        }))
        .plugin(
            tauri_plugin_window_state::Builder::new()
                .with_state_flags(window_flags())
                .build(),
        )
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            let handle = app.handle().clone();
            let (data, backups) = data_dirs(&handle)?;
            app.manage(Shell {
                storage: Arc::new(Storage::new(data, backups)),
                quit_registered: AtomicBool::new(false),
                quit_done: Mutex::new(None),
                closing: AtomicBool::new(false),
                update: Mutex::new(None),
            });
            open_window(&handle)?;
            if !cfg!(debug_assertions) {
                start_updates(handle);
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            let WindowEvent::CloseRequested { api, .. } = event else {
                return;
            };
            let app = window.app_handle().clone();
            // Second request, from `destroy` below: let it close.
            if app.state::<Shell>().closing.swap(true, Ordering::SeqCst) {
                return;
            }
            api.prevent_close();
            let _ = app.save_window_state(window_flags());
            webview::save_zoom(window);
            let _ = window.hide();
            let window = window.clone();
            tauri::async_runtime::spawn(async move {
                flush_before_close(&app).await;
                let _ = window.destroy();
            });
        })
        .invoke_handler(tauri::generate_handler![
            read_data,
            write_data,
            list_backups,
            write_backup,
            read_backup,
            backup_folder,
            choose_backup_folder,
            open_backup_folder,
            import_file,
            open_external,
            before_quit_register,
            before_quit_done,
            app_version,
            update_ready_version,
            restart_to_update,
            zoom_step,
        ])
        .run(tauri::generate_context!())
        .expect("Agenda d'Oriane n'a pas pu démarrer");
}
