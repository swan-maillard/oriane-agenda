use super::*;
use std::sync::Arc;
use tempfile::TempDir;

fn setup() -> (TempDir, Storage) {
    let dir = TempDir::new().unwrap();
    let storage = Storage::with_keep(dir.path().join("data"), dir.path().join("copies"), 3);
    (dir, storage)
}

#[test]
fn read_data_is_none_before_the_first_write() {
    let (_dir, storage) = setup();
    assert_eq!(storage.read_data().unwrap(), None);
}

#[test]
fn write_data_then_read_data() {
    let (_dir, storage) = setup();
    storage.write_data(r#"{"a":1}"#).unwrap();
    assert_eq!(storage.read_data().unwrap().as_deref(), Some(r#"{"a":1}"#));
}

#[test]
fn write_data_is_atomic_and_keeps_the_previous_file() {
    let (_dir, storage) = setup();
    storage.write_data(r#"{"v":1}"#).unwrap();
    storage.write_data(r#"{"v":2}"#).unwrap();
    let data = storage.data_file();
    let bak = data.with_file_name("agenda.json.bak");
    assert_eq!(fs::read_to_string(&bak).unwrap(), r#"{"v":1}"#);
    assert!(!data.with_file_name("agenda.json.tmp").exists());
    // A leftover temp file from a crash is simply overwritten next time.
    fs::write(data.with_file_name("agenda.json.tmp"), "half").unwrap();
    storage.write_data(r#"{"v":3}"#).unwrap();
    assert_eq!(fs::read_to_string(&data).unwrap(), r#"{"v":3}"#);
}

#[test]
fn a_damaged_file_never_replaces_a_good_bak() {
    let (_dir, storage) = setup();
    storage.write_data(r#"{"v":1}"#).unwrap();
    storage.write_data(r#"{"v":2}"#).unwrap();
    fs::write(storage.data_file(), "{broken").unwrap();
    storage.write_data(r#"{"v":3}"#).unwrap();
    let bak = storage.data_file().with_file_name("agenda.json.bak");
    assert_eq!(fs::read_to_string(bak).unwrap(), r#"{"v":1}"#);
}

#[test]
fn write_data_refuses_too_large_content() {
    let (_dir, storage) = setup();
    let big = "a".repeat(MAX_BYTES + 1);
    assert_eq!(
        storage.write_data(&big).unwrap_err(),
        "Contenu trop volumineux"
    );
}

#[test]
fn concurrent_writes_are_serialised_and_flush_waits() {
    let (_dir, storage) = setup();
    let storage = Arc::new(storage);
    let threads: Vec<_> = (0..8)
        .map(|i| {
            let s = storage.clone();
            std::thread::spawn(move || s.write_data(&format!(r#"{{"v":{i}}}"#)).unwrap())
        })
        .collect();
    threads.into_iter().for_each(|t| t.join().unwrap());
    storage.flush();
    let text = storage.read_data().unwrap().unwrap();
    assert!(serde_json::from_str::<serde_json::Value>(&text).is_ok());
}

#[test]
fn backup_folder_defaults_then_follows_the_config() {
    let (dir, storage) = setup();
    assert_eq!(storage.backup_folder(), dir.path().join("copies"));
    let other = dir.path().join("elsewhere");
    storage.set_backup_folder(&other).unwrap();
    assert_eq!(storage.backup_folder(), other);
    fs::write(storage.config_file(), "not json").unwrap();
    assert_eq!(storage.backup_folder(), dir.path().join("copies"));
}

#[test]
fn list_backups_is_empty_without_folder_then_newest_first() {
    let (_dir, storage) = setup();
    assert!(storage.list_backups().unwrap().is_empty());
    storage
        .write_backup("agenda-2026-12-01.json", "{}")
        .unwrap();
    std::thread::sleep(Duration::from_millis(20));
    storage.write_backup("export.json", r#"{"x":1}"#).unwrap();
    fs::write(storage.backup_folder().join("notes.txt"), "x").unwrap();
    let list = storage.list_backups().unwrap();
    let names: Vec<_> = list.iter().map(|b| b.name.as_str()).collect();
    assert_eq!(names, ["export.json", "agenda-2026-12-01.json"]);
    assert_eq!(list[0].size, 7);
    assert!(list[0].saved_at.ends_with('Z') && list[0].saved_at.len() == 24);
}

#[test]
fn write_backup_keeps_the_newest_daily_copies_only() {
    let (_dir, storage) = setup();
    for day in 1..=5 {
        storage
            .write_backup(&format!("agenda-2026-12-0{day}.json"), "{}")
            .unwrap();
    }
    storage.write_backup("manual.json", "{}").unwrap();
    let mut names: Vec<_> = storage
        .list_backups()
        .unwrap()
        .into_iter()
        .map(|b| b.name)
        .collect();
    names.sort();
    assert_eq!(
        names,
        [
            "agenda-2026-12-03.json",
            "agenda-2026-12-04.json",
            "agenda-2026-12-05.json",
            "manual.json"
        ]
    );
}

#[test]
fn write_backup_refuses_names_outside_the_folder() {
    let (_dir, storage) = setup();
    assert!(storage.write_backup("../evil.json", "{}").is_err());
    assert!(storage.read_backup("..\\evil.json").is_err());
}

#[test]
fn read_backup_restores_the_copy() {
    let (_dir, storage) = setup();
    storage
        .write_backup("agenda-2026-12-10.json", r#"{"saved":true}"#)
        .unwrap();
    assert_eq!(
        storage.read_backup("agenda-2026-12-10.json").unwrap(),
        r#"{"saved":true}"#
    );
    assert!(storage.read_backup("missing.json").is_err());
}

#[test]
fn read_import_refuses_large_files() {
    let (dir, _storage) = setup();
    let file = dir.path().join("big.json");
    fs::write(&file, vec![b' '; MAX_BYTES + 1]).unwrap();
    assert_eq!(read_import(&file).unwrap_err(), "Fichier trop volumineux");
    fs::write(&file, "{}").unwrap();
    assert_eq!(read_import(&file).unwrap(), "{}");
}

#[test]
fn reads_what_the_electron_version_left() {
    let dir = TempDir::new().unwrap();
    let (data_dir, backup_dir) =
        default_dirs(&dir.path().join("Roaming"), &dir.path().join("Docs"));
    assert!(data_dir.ends_with("Agenda d'Oriane"));
    assert!(backup_dir.ends_with("Agenda d'Oriane/Sauvegardes"));
    // Layout written by Electron 1.0.0: data file, its .bak, a chosen backup folder.
    let custom = dir.path().join("Mes copies");
    fs::create_dir_all(&data_dir).unwrap();
    fs::create_dir_all(&custom).unwrap();
    fs::write(data_dir.join("agenda.json"), r#"{"version":1}"#).unwrap();
    fs::write(data_dir.join("agenda.json.bak"), r#"{"version":0}"#).unwrap();
    let config = serde_json::json!({ "backupFolder": custom.to_string_lossy() });
    fs::write(data_dir.join("config.json"), config.to_string()).unwrap();
    fs::write(custom.join("agenda-2026-12-09.json"), "{}").unwrap();

    let storage = Storage::new(data_dir, backup_dir);
    assert_eq!(
        storage.read_data().unwrap().as_deref(),
        Some(r#"{"version":1}"#)
    );
    assert_eq!(storage.backup_folder(), custom);
    assert_eq!(storage.list_backups().unwrap().len(), 1);
}
