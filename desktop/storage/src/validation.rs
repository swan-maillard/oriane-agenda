//! Checks on everything that crosses from the page to the file system.

pub const MAX_BYTES: usize = 20 * 1024 * 1024;

pub fn assert_backup_name(name: &str) -> Result<&str, String> {
    let valid = !name.is_empty()
        && name.len() <= 120
        && name.ends_with(".json")
        && name.len() > ".json".len()
        && name
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'_' | b'.' | b'-'))
        && name != ".json"
        && !name.starts_with("..");
    if valid {
        Ok(name)
    } else {
        Err("Nom de fichier non valide".into())
    }
}

pub fn assert_json_text(text: &str) -> Result<&str, String> {
    if text.len() > MAX_BYTES {
        return Err("Contenu trop volumineux".into());
    }
    Ok(text)
}

/// `agenda-YYYY-MM-DD.json` or `agenda-YYYY-MM-DD-HHMM.json`: the copies pruned to the newest.
pub fn is_daily_backup(name: &str) -> bool {
    let Some(stem) = name
        .strip_prefix("agenda-")
        .and_then(|s| s.strip_suffix(".json"))
    else {
        return false;
    };
    let digits = |s: &str| !s.is_empty() && s.bytes().all(|b| b.is_ascii_digit());
    let parts: Vec<&str> = stem.split('-').collect();
    let date_ok = parts.len() >= 3
        && parts[0].len() == 4
        && parts[1].len() == 2
        && parts[2].len() == 2
        && parts[..3].iter().all(|p| digits(p));
    match parts.len() {
        3 => date_ok,
        4 => date_ok && parts[3].len() == 4 && digits(parts[3]),
        _ => false,
    }
}

/// The URL when it may be opened outside the app (http, https, mailto), else `None`.
pub fn safe_external_url(url: &str) -> Option<&str> {
    if url.len() > 2048 || url.chars().any(|c| c.is_control() || c.is_whitespace()) {
        return None;
    }
    let lower = url.to_ascii_lowercase();
    let web = ["https://", "http://"]
        .iter()
        .any(|p| lower.starts_with(p) && url.len() > p.len());
    let mail = lower.starts_with("mailto:") && url.len() > "mailto:".len();
    (web || mail).then_some(url)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn backup_names() {
        assert!(assert_backup_name("agenda-2026-12-10.json").is_ok());
        assert!(assert_backup_name("export_1.json").is_ok());
        for bad in [
            "",
            "../x.json",
            "a/b.json",
            "a\\b.json",
            "x.txt",
            ".json",
            "é.json",
        ] {
            assert!(assert_backup_name(bad).is_err(), "{bad}");
        }
        assert!(assert_backup_name(&format!("{}.json", "a".repeat(120))).is_err());
    }

    #[test]
    fn json_text_size() {
        assert!(assert_json_text("{}").is_ok());
        assert!(assert_json_text(&"a".repeat(MAX_BYTES + 1)).is_err());
    }

    #[test]
    fn daily_backups() {
        assert!(is_daily_backup("agenda-2026-12-10.json"));
        assert!(is_daily_backup("agenda-2026-12-10-0930.json"));
        assert!(!is_daily_backup("agenda-2026-12-1.json"));
        assert!(!is_daily_backup("agenda-2026-12-10-93.json"));
        assert!(!is_daily_backup("export.json"));
    }

    #[test]
    fn external_urls() {
        assert!(safe_external_url("https://example.org/a").is_some());
        assert!(safe_external_url("mailto:a@b.fr").is_some());
        for bad in [
            "file:///c:/x",
            "javascript:alert(1)",
            "https://",
            "https://a b",
            "ftp://x",
        ] {
            assert!(safe_external_url(bad).is_none(), "{bad}");
        }
    }
}
