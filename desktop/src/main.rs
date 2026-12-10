// No console window behind the app in release.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    agenda_oriane_lib::run();
}
