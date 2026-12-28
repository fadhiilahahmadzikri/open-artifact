use std::env;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

fn find_msvc_rc() -> PathBuf {
    if let Some(path_env) = env::var_os("PATH") {
        for dir in env::split_paths(&path_env) {
            let candidate = dir.join("rc.exe");
            if candidate.is_file() {
                return candidate;
            }
        }
    }

    for env_key in ["ProgramFiles(x86)", "ProgramFiles"] {
        let Some(base) = env::var_os(env_key) else {
            continue;
        };
        let bin_root = Path::new(&base).join("Windows Kits").join("10").join("bin");
        let Ok(entries) = fs::read_dir(&bin_root) else {
            continue;
        };
        let mut versions: Vec<PathBuf> = entries
            .filter_map(Result::ok)
            .map(|entry| entry.path().join("x64").join("rc.exe"))
            .filter(|candidate| candidate.is_file())
            .collect();
        versions.sort();
        if let Some(latest) = versions.pop() {
            return latest;
        }
    }

    PathBuf::from("rc.exe")
}

fn main() {
    println!("cargo:rerun-if-changed=launcher.rc");
    println!("cargo:rerun-if-changed=../../assets/open-artifact.ico");

    let target_os = env::var("CARGO_CFG_TARGET_OS").unwrap_or_default();
    if target_os != "windows" {
        return;
    }

    let out_dir = PathBuf::from(env::var("OUT_DIR").expect("OUT_DIR must be set"));
    let target_env = env::var("CARGO_CFG_TARGET_ENV").unwrap_or_default();

    let res_obj = if target_env == "msvc" {
        let out = out_dir.join("launcher.res");
        let rc = find_msvc_rc();
        let status = Command::new(&rc)
            .args(["/nologo", "/fo"])
            .arg(&out)
            .arg("launcher.rc")
            .status()
            .unwrap_or_else(|err| panic!("failed to launch {}: {err}", rc.display()));
        assert!(status.success(), "{} exited with {status}", rc.display());
        out
    } else {
        let out = out_dir.join("launcher_res.o");
        let status = Command::new("windres")
            .args(["-O", "coff", "-i", "launcher.rc", "-o"])
            .arg(&out)
            .status()
            .expect("failed to launch windres to embed Windows launcher resources");
        assert!(status.success(), "windres exited with {status}");
        out
    };

    println!("cargo:rustc-link-arg={}", res_obj.display());
}
