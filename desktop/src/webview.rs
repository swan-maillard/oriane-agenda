//! WebView2 settings the window builder does not expose: the zoom kept between sessions and,
//! in release, no browser context menu outside text fields.
use crate::zoom;
use tauri::{Manager, WebviewWindow, Window};

/// Restores the saved zoom and, when `lock_menus`, hides WebView2's default context menu
/// (Back, Reload, Inspect...) except in editable elements, which keep cut/copy/paste/spelling.
pub fn setup(win: &WebviewWindow, saved_zoom: Option<f64>, lock_menus: bool) {
    if let Some(factor) = saved_zoom {
        let _ = win.set_zoom(factor);
    }
    #[cfg(windows)]
    if lock_menus {
        let _ = win.with_webview(|view| {
            if let Err(e) = windows::lock_menus(view.controller()) {
                eprintln!("menu contextuel : {e}");
            }
        });
    }
    #[cfg(not(windows))]
    let _ = lock_menus;
}

/// Ctrl +/-/0 pressed in the page (`step` of 0 resets), since the browser keys are off.
pub fn step_zoom(win: &WebviewWindow, step: f64) {
    #[cfg(windows)]
    let _ = win.with_webview(move |view| {
        if let Some(now) = windows::zoom_factor(view.controller()) {
            windows::set_zoom_factor(view.controller(), zoom::next(now, step));
        }
    });
    #[cfg(not(windows))]
    let _ = (win, step);
}

/// Writes the current zoom beside the window state (called when the window closes).
pub fn save_zoom(window: &Window) {
    #[cfg(windows)]
    {
        let Some(win) = window.app_handle().get_webview_window(window.label()) else {
            return;
        };
        let Ok(dir) = window.app_handle().path().app_config_dir() else {
            return;
        };
        let _ = win.with_webview(move |view| {
            if let Some(factor) = windows::zoom_factor(view.controller()) {
                let _ = zoom::save(&dir, factor);
            }
        });
    }
    #[cfg(not(windows))]
    let _ = window;
}

#[cfg(windows)]
mod windows {
    use webview2_com::ContextMenuRequestedEventHandler;
    use webview2_com::Microsoft::Web::WebView2::Win32::{
        ICoreWebView2Controller, ICoreWebView2_11,
    };
    use windows_core::Interface;

    pub fn zoom_factor(controller: ICoreWebView2Controller) -> Option<f64> {
        let mut factor = 1.0;
        unsafe { controller.ZoomFactor(&mut factor) }.ok()?;
        Some(factor)
    }

    pub fn set_zoom_factor(controller: ICoreWebView2Controller, factor: f64) {
        let _ = unsafe { controller.SetZoomFactor(factor) };
    }

    pub fn lock_menus(controller: ICoreWebView2Controller) -> windows_core::Result<()> {
        let view: ICoreWebView2_11 = unsafe { controller.CoreWebView2()? }.cast()?;
        let handler = ContextMenuRequestedEventHandler::create(Box::new(|_view, args| {
            let Some(args) = args else { return Ok(()) };
            let mut editable = false.into();
            unsafe { args.ContextMenuTarget()?.IsEditable(&mut editable)? };
            if !editable.as_bool() {
                unsafe { args.SetHandled(true)? };
            }
            Ok(())
        }));
        let mut token = Default::default();
        unsafe { view.add_ContextMenuRequested(&handler, &mut token) }
    }
}
