//! Explorer launcher. Exists only so double-click never flashes a console window.
//! All behaviour lives in open-artifact.exe.
#![windows_subsystem = "windows"]

use std::env;
use std::os::windows::process::CommandExt;
use std::process::Command;

const CREATE_NO_WINDOW: u32 = 0x0800_0000;

fn main() {
    // Usage: open-artifactw.exe [--export] <file>
    let mut args = env::args_os().skip(1).peekable();
    let subcommand = if args.peek().is_some_and(|a| a == "--export") {
        args.next();
        "export"
    } else {
        "open"
    };
    let (Some(file), Ok(me)) = (args.next(), env::current_exe()) else {
        return;
    };
    let Some(app_dir) = me.parent() else {
        return;
    };
    // The working directory is the app folder, never the folder holding the artifact.
    // `--from-shell` tells the CLI to report errors in the browser, not on stderr.
    let _ = Command::new(app_dir.join("open-artifact.exe"))
        .current_dir(app_dir)
        .args([subcommand, "--from-shell", "--"])
        .arg(file)
        .creation_flags(CREATE_NO_WINDOW)
        .spawn();
}
