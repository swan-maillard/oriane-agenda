//! The page zoom (Ctrl +/-/0, Ctrl + wheel), kept in `zoom.json` beside the window state.
use std::path::Path;

/// WebView2's own bounds for the zoom factor.
const MIN: f64 = 0.25;
const MAX: f64 = 5.0;
const FILE: &str = "zoom.json";

pub fn clamp(factor: f64) -> f64 {
    if factor.is_finite() {
        factor.clamp(MIN, MAX)
    } else {
        1.0
    }
}

/// The factor after a Ctrl +/- press (`step` of 0 resets it).
pub fn next(current: f64, step: f64) -> f64 {
    if step == 0.0 {
        1.0
    } else {
        // Rounded so ten presses of 0.1 do not drift (1.0000000000000002).
        clamp(((current + step) * 100.0).round() / 100.0)
    }
}

pub fn parse(text: &str) -> Option<f64> {
    let value: serde_json::Value = serde_json::from_str(text).ok()?;
    Some(clamp(value.get("factor")?.as_f64()?))
}

pub fn render(factor: f64) -> String {
    format!("{{\"factor\":{}}}", clamp(factor))
}

pub fn load(dir: &Path) -> Option<f64> {
    parse(&std::fs::read_to_string(dir.join(FILE)).ok()?)
}

pub fn save(dir: &Path, factor: f64) -> std::io::Result<()> {
    std::fs::create_dir_all(dir)?;
    std::fs::write(dir.join(FILE), render(factor))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clamps_to_webview_bounds() {
        assert_eq!(clamp(0.1), 0.25);
        assert_eq!(clamp(9.0), 5.0);
        assert_eq!(clamp(1.2), 1.2);
        assert_eq!(clamp(f64::NAN), 1.0);
    }

    #[test]
    fn steps_without_drift() {
        let mut f = 1.0;
        for _ in 0..3 {
            f = next(f, 0.1);
        }
        assert_eq!(f, 1.3);
        assert_eq!(next(f, 0.0), 1.0);
        assert_eq!(next(5.0, 0.1), 5.0);
        assert_eq!(next(0.25, -0.1), 0.25);
    }

    #[test]
    fn parse_rejects_garbage_and_clamps() {
        assert_eq!(parse("{\"factor\":1.4}"), Some(1.4));
        assert_eq!(parse("{\"factor\":99}"), Some(5.0));
        assert_eq!(parse("not json"), None);
        assert_eq!(parse("{\"factor\":\"x\"}"), None);
        assert_eq!(parse("{}"), None);
    }

    #[test]
    fn saves_and_loads() {
        let dir = std::env::temp_dir().join(format!("agenda-zoom-{}", std::process::id()));
        assert_eq!(load(&dir), None);
        save(&dir, 1.6).unwrap();
        assert_eq!(load(&dir), Some(1.6));
        save(&dir, 0.0).unwrap();
        assert_eq!(load(&dir), Some(0.25));
        let _ = std::fs::remove_dir_all(&dir);
    }
}
