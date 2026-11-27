# Meridian POS

A fast, focused desktop point of sale built with Tauri 2, React 19, TypeScript 6, Vite 8 and Tailwind CSS v4. The Rust backend samples live terminal telemetry with `sysinfo` and persists the POS catalog, customers and orders to a local SQLite database.

## Run

```bash
npm install
./scripts/launch-dev.sh # native dev window; starts Vite before the Tauri shell
npm run dev          # browser preview with demo telemetry
```

## Build

```bash
npx tauri build      # release binary + .deb/.rpm/AppImage in src-tauri/target/release/bundle
npm run build        # TypeScript check + Vite production build
npm run lint
```

The release profile uses LTO, a single codegen unit, stripping and `panic = "abort"`.

## Local database

The native app stores its session in `meridian.sqlite` under Tauri's `app_data_dir` (typically `~/.local/share/com.meridian.pos/`). Products, customers and orders are written in a single transaction whenever the session changes, and the sample catalog is seeded on first launch. Settings shows the exact database path for the current machine. Browser preview mode uses `localStorage` instead of SQLite.

## Receipt printer

Completed sales feed a thermal-style receipt adapted from the [dqnamo Receipt Printer lab](https://www.dqnamo.com/lab/receipt-printer). The inline panel moves through `processing → printing → complete`, shows the printed paper with line items, totals, tender and order code in the register's right column, and offers a fresh ticket when the paper finishes feeding. Settings → **Auto-print receipts** controls whether the receipt panel opens after a sale; any completed ticket can be reprinted inside its detail panel in Orders.

## Notifications

All success, error, warning and info notifications use [sileo](https://sileo.aaryan.design/docs), rendered once from the app root with a top-center `Toaster` that follows the current theme. Fire them with `sileo.success()`, `sileo.error()`, `sileo.warning()` or `sileo.info()` from any view.

## GNOME desktop integration

Install the branded launcher and hicolor icons into `$XDG_DATA_HOME` (`~/.local/share` by default):

```bash
./scripts/install-desktop-entry.sh
```

This installs two `.desktop` entries — **Meridian POS** (release binary) and **Meridian POS (Dev)** (`scripts/launch-dev.sh`) — plus the lime-on-ink logo at 32/64/128/256px and as an SVG. Both entries use the app ID `com.meridian.pos`, and the Linux binary sets its GTK program name to that same ID so GNOME matches the window class to the branded dock icon.

## Layout

- `src-tauri/src/lib.rs` — Tauri commands and shared `Mutex<sysinfo::System>` sampler.
- `src-tauri/src/db.rs` — SQLite schema, session read/write commands and persistence tests.
- `src/App.tsx` — app shell, views, persisted session state and ⌘K commands.
- `src/components/` — Hairline UI primitives, the receipt printer and Meridian screens.
- `src/lib/` — types, demo data, formatters, persistence helpers and `invoke()` wrappers.
- `assets/*.desktop`, `scripts/install-desktop-entry.sh` — Linux desktop integration.
