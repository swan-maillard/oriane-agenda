//! The data file, the copies and their folder. Plain `std::fs`, no Tauri: tested on any OS.
pub mod validation;

use serde::Serialize;
use std::fs::{self, File, OpenOptions};
use std::io::{ErrorKind, Write};
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{Duration, SystemTime};
use validation::{assert_backup_name, assert_json_text, is_daily_backup, MAX_BYTES};

pub use validation::safe_external_url;

pub const PRODUCT: &str = "Agenda d'Oriane";
pub const KEEP_BACKUPS: usize = 14;
const RENAME_ATTEMPTS: u32 = 8;

pub type Result<T> = std::result::Result<T, String>;

fn io(error: std::io::Error) -> String {
    error.to_string()
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupFile {
    pub name: String,
    pub saved_at: String,
    pub size: u64,
}

/// The folders the Electron version used: `%APPDATA%\<PRODUCT>` and
/// `Documents\<PRODUCT>\Sauvegardes`. Kept as they are, so its data is read without import.
pub fn default_dirs(app_data: &Path, documents: &Path) -> (PathBuf, PathBuf) {
    (
        app_data.join(PRODUCT),
        documents.join(PRODUCT).join("Sauvegardes"),
    )
}

pub struct Storage {
    data_dir: PathBuf,
    default_backup_dir: PathBuf,
    keep: usize,
    /// Serialises writes; holding it also means no write is in progress (`flush`).
    writing: Mutex<()>,
}

fn read_if_exists(path: &Path) -> Result<Option<String>> {
    match fs::read_to_string(path) {
        Ok(text) => Ok(Some(text)),
        Err(e) if e.kind() == ErrorKind::NotFound => Ok(None),
        Err(e) => Err(io(e)),
    }
}

fn rename_with_retry(from: &Path, to: &Path) -> std::io::Result<()> {
    let mut delay = 25;
    let mut attempt = 1;
    loop {
        match fs::rename(from, to) {
            Ok(()) => return Ok(()),
            // An antivirus or indexer holding the target briefly: try again.
            Err(e) if e.kind() == ErrorKind::PermissionDenied && attempt < RENAME_ATTEMPTS => {
                std::thread::sleep(Duration::from_millis(delay));
                delay = (delay * 2).min(1000);
                attempt += 1;
            }
            Err(e) => return Err(e),
        }
    }
}

/// Same-folder temp file, fsync, then rename: a crash leaves the old or the new file whole.
pub fn write_atomic(target: &Path, content: &str) -> Result<()> {
    let mut tmp = target.as_os_str().to_owned();
    tmp.push(".tmp");
    let tmp = PathBuf::from(tmp);
    {
        let mut file: File = OpenOptions::new()
            .write(true)
            .create(true)
            .truncate(true)
            .open(&tmp)
            .map_err(io)?;
        file.write_all(content.as_bytes()).map_err(io)?;
        file.sync_all().map_err(io)?;
    }
    rename_with_retry(&tmp, target).map_err(|e| {
        let _ = fs::remove_file(&tmp);
        io(e)
    })
}

fn iso(time: SystemTime) -> String {
    let format = time::macros::format_description!(
        "[year]-[month]-[day]T[hour]:[minute]:[second].[subsecond digits:3]Z"
    );
    time::OffsetDateTime::from(time)
        .format(&format)
        .unwrap_or_default()
}

/// A file picked in the open dialog: refused above the size limit.
pub fn read_import(path: &Path) -> Result<String> {
    if fs::metadata(path).map_err(io)?.len() > MAX_BYTES as u64 {
        return Err("Fichier trop volumineux".into());
    }
    fs::read_to_string(path).map_err(io)
}

impl Storage {
    pub fn new(data_dir: PathBuf, default_backup_dir: PathBuf) -> Self {
        Self::with_keep(data_dir, default_backup_dir, KEEP_BACKUPS)
    }

    pub fn with_keep(data_dir: PathBuf, default_backup_dir: PathBuf, keep: usize) -> Self {
        Self {
            data_dir,
            default_backup_dir,
            keep,
            writing: Mutex::new(()),
        }
    }

    pub fn data_file(&self) -> PathBuf {
        self.data_dir.join("agenda.json")
    }

    fn config_file(&self) -> PathBuf {
        self.data_dir.join("config.json")
    }

    pub fn read_data(&self) -> Result<Option<String>> {
        read_if_exists(&self.data_file())
    }

    /// Keeps the previous file as `agenda.json.bak` when it parses, then writes atomically.
    pub fn write_data(&self, json: &str) -> Result<()> {
        assert_json_text(json)?;
        let _guard = self.writing.lock().unwrap_or_else(|p| p.into_inner());
        fs::create_dir_all(&self.data_dir).map_err(io)?;
        let file = self.data_file();
        if let Ok(Some(current)) = read_if_exists(&file) {
            // Never replace a good .bak with a damaged file.
            if serde_json::from_str::<serde_json::Value>(&current).is_ok() {
                let mut bak = file.as_os_str().to_owned();
                bak.push(".bak");
                let _ = fs::copy(&file, PathBuf::from(bak));
            }
        }
        write_atomic(&file, json)
    }

    /// Returns once no write is in progress.
    pub fn flush(&self) {
        drop(self.writing.lock().unwrap_or_else(|p| p.into_inner()));
    }

    pub fn backup_folder(&self) -> PathBuf {
        let configured = read_if_exists(&self.config_file())
            .ok()
            .flatten()
            .and_then(|text| serde_json::from_str::<serde_json::Value>(&text).ok())
            .and_then(|v| v.get("backupFolder")?.as_str().map(str::to_owned))
            .filter(|s| !s.is_empty());
        configured.map_or_else(|| self.default_backup_dir.clone(), PathBuf::from)
    }

    pub fn set_backup_folder(&self, folder: &Path) -> Result<()> {
        fs::create_dir_all(&self.data_dir).map_err(io)?;
        let json = serde_json::json!({ "backupFolder": folder.to_string_lossy() }).to_string();
        write_atomic(&self.config_file(), &json)
    }

    /// Newest first, then by name.
    pub fn list_backups(&self) -> Result<Vec<BackupFile>> {
        let folder = self.backup_folder();
        let entries = match fs::read_dir(&folder) {
            Ok(entries) => entries,
            Err(e) if e.kind() == ErrorKind::NotFound => return Ok(vec![]),
            Err(e) => return Err(io(e)),
        };
        let mut files: Vec<BackupFile> = entries
            .filter_map(|entry| {
                let entry = entry.ok()?;
                let name = entry.file_name().into_string().ok()?;
                assert_backup_name(&name).ok()?;
                let info = entry.metadata().ok()?;
                info.is_file().then(|| BackupFile {
                    saved_at: iso(info.modified().unwrap_or(SystemTime::UNIX_EPOCH)),
                    size: info.len(),
                    name,
                })
            })
            .collect();
        files.sort_by(|a, b| {
            b.saved_at
                .cmp(&a.saved_at)
                .then_with(|| b.name.cmp(&a.name))
        });
        Ok(files)
    }

    fn prune(&self, folder: &Path) -> Result<()> {
        let mut daily: Vec<String> = fs::read_dir(folder)
            .map_err(io)?
            .filter_map(|e| e.ok()?.file_name().into_string().ok())
            .filter(|n| is_daily_backup(n))
            .collect();
        daily.sort();
        let extra = daily.len().saturating_sub(self.keep);
        for name in &daily[..extra] {
            let _ = fs::remove_file(folder.join(name));
        }
        Ok(())
    }

    /// Into the backup folder, then keeps the newest daily copies.
    pub fn write_backup(&self, name: &str, json: &str) -> Result<()> {
        assert_backup_name(name)?;
        assert_json_text(json)?;
        let folder = self.backup_folder();
        fs::create_dir_all(&folder).map_err(io)?;
        write_atomic(&folder.join(name), json)?;
        self.prune(&folder)
    }

    pub fn read_backup(&self, name: &str) -> Result<String> {
        assert_backup_name(name)?;
        read_import(&self.backup_folder().join(name))
    }
}

#[cfg(test)]
mod tests;
