use std::env;
use std::path::PathBuf;
use std::process::Command;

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
        let status = Command::new("rc.exe")
            .args(["/nologo", "/fo"])
            .arg(&out)
            .arg("launcher.rc")
            .status()
            .expect("failed to launch rc.exe to embed Windows launcher resources");
        assert!(status.success(), "rc.exe exited with {status}");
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
