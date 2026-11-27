#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    // GTK derives WM_CLASS from the process name. Set it to the desktop entry ID
    // before Tauri initializes GTK so GNOME can match the window to its icon.
    #[cfg(target_os = "linux")]
    {
        use std::ffi::CString;
        use std::os::raw::c_char;

        unsafe extern "C" {
            fn g_set_prgname(prgname: *const c_char);
        }

        if let Ok(name) = CString::new("com.meridian.pos") {
            unsafe { g_set_prgname(name.as_ptr()) };
        }
    }

    meridian_pos_lib::run()
}
