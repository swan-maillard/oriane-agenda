// The app manifest turns each command into a permission: the webview gets only those listed in
// capabilities/main.json.
fn main() {
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "read_data",
            "write_data",
            "list_backups",
            "write_backup",
            "read_backup",
            "backup_folder",
            "choose_backup_folder",
            "open_backup_folder",
            "import_file",
            "open_external",
            "before_quit_register",
            "before_quit_done",
            "app_version",
            "update_ready_version",
            "restart_to_update",
            "zoom_step",
        ]),
    ))
    .expect("tauri build");
}
