//! Local SQLite persistence for the POS session.
//!
//! Everything stays on the terminal: one database file under Tauri's app data
//! directory, with separate tables for the catalog, customers and tickets.
//! The frontend sends the whole session on change; this module writes it in a
//! single transaction so a crash never leaves a half-saved catalog.

use std::path::{Path, PathBuf};

use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StoredProduct {
    pub id: String,
    pub name: String,
    pub sku: String,
    pub category: String,
    pub price: f64,
    pub stock: i64,
    pub unit: String,
    pub icon: String,
    pub tone: String,
    pub tag: Option<String>,
    pub image: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StoredCategory {
    pub name: String,
    pub icon: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StoredCustomer {
    pub id: String,
    pub name: String,
    pub email: String,
    pub phone: String,
    pub tier: String,
    pub visits: i64,
    pub lifetime_spend: f64,
    pub joined: String,
    pub tone: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StoredOrderItem {
    pub name: String,
    pub quantity: i64,
    pub price: f64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StoredOrder {
    pub id: String,
    pub code: String,
    pub customer: String,
    pub items: Vec<StoredOrderItem>,
    pub subtotal: f64,
    pub discount: f64,
    pub tax: f64,
    pub total: f64,
    pub tender: String,
    pub cash_tendered: Option<f64>,
    pub change_due: Option<f64>,
    pub status: String,
    pub created_at: String,
    pub cashier: String,
}

/// Daraja app credentials used by the Register M-Pesa prompt.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StoredMpesaCredentials {
    pub environment: String,
    pub consumer_key: String,
    pub consumer_secret: String,
    pub business_shortcode: String,
    pub passkey: String,
    pub callback_url: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StoredState {
    pub products: Vec<StoredProduct>,
    pub categories: Vec<StoredCategory>,
    pub customers: Vec<StoredCustomer>,
    pub orders: Vec<StoredOrder>,
}

const SCHEMA: &str = "
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS products (
    id       TEXT PRIMARY KEY,
    name     TEXT NOT NULL,
    sku      TEXT NOT NULL,
    category TEXT NOT NULL,
    price    REAL NOT NULL,
    stock    INTEGER NOT NULL,
    unit     TEXT NOT NULL,
    icon     TEXT NOT NULL,
    tone     TEXT NOT NULL,
    tag      TEXT,
    image    TEXT
);

CREATE TABLE IF NOT EXISTS categories (
    name TEXT PRIMARY KEY,
    icon TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS customers (
    id             TEXT PRIMARY KEY,
    name           TEXT NOT NULL,
    email          TEXT NOT NULL,
    phone          TEXT NOT NULL,
    tier           TEXT NOT NULL,
    visits         INTEGER NOT NULL,
    lifetime_spend REAL NOT NULL,
    joined         TEXT NOT NULL,
    tone           TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
    id          TEXT PRIMARY KEY,
    code        TEXT NOT NULL,
    customer    TEXT NOT NULL,
    items_json  TEXT NOT NULL,
    subtotal    REAL NOT NULL,
    discount    REAL NOT NULL,
    tax         REAL NOT NULL,
    total        REAL NOT NULL,
    tender       TEXT NOT NULL,
    cash_tendered REAL,
    change_due    REAL,
    status       TEXT NOT NULL,
    created_at   TEXT NOT NULL,
    cashier      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mpesa_credentials (
    id                 INTEGER PRIMARY KEY CHECK (id = 1),
    environment        TEXT NOT NULL,
    consumer_key       TEXT NOT NULL,
    consumer_secret    TEXT NOT NULL,
    business_shortcode TEXT NOT NULL,
    passkey            TEXT NOT NULL,
    callback_url       TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS app_settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_sku ON products (sku);
";

pub fn database_path(app: &AppHandle) -> Result<PathBuf, String> {
    let directory = app
        .path()
        .app_data_dir()
        .map_err(|error| format!("Could not resolve app data directory: {error}"))?;
    std::fs::create_dir_all(&directory)
        .map_err(|error| format!("Could not create app data directory: {error}"))?;
    Ok(directory.join("meridian.sqlite"))
}

fn table_has_column(connection: &Connection, table: &str, column: &str) -> Result<bool, String> {
    let statement = match table {
        "products" => "PRAGMA table_info(products)",
        "orders" => "PRAGMA table_info(orders)",
        _ => return Err(format!("Unknown migration table: {table}")),
    };
    let mut statement = connection
        .prepare(statement)
        .map_err(|error| error.to_string())?;
    let columns = statement
        .query_map([], |row| row.get::<_, String>(1))
        .map_err(|error| error.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|error| error.to_string())?;
    Ok(columns.iter().any(|name| name == column))
}

fn migrate_schema(connection: &Connection) -> Result<(), String> {
    if !table_has_column(connection, "products", "image")? {
        connection
            .execute("ALTER TABLE products ADD COLUMN image TEXT", [])
            .map_err(|error| format!("Could not add image to products: {error}"))?;
    }
    if !table_has_column(connection, "orders", "cash_tendered")? {
        connection
            .execute("ALTER TABLE orders ADD COLUMN cash_tendered REAL", [])
            .map_err(|error| format!("Could not add cash_tendered to orders: {error}"))?;
    }
    if !table_has_column(connection, "orders", "change_due")? {
        connection
            .execute("ALTER TABLE orders ADD COLUMN change_due REAL", [])
            .map_err(|error| format!("Could not add change_due to orders: {error}"))?;
    }
    Ok(())
}

pub fn open(path: &Path) -> Result<Connection, String> {
    let connection = Connection::open(path)
        .map_err(|error| format!("Could not open the database: {error}"))?;
    connection
        .execute_batch(SCHEMA)
        .map_err(|error| format!("Could not initialise the database: {error}"))?;
    migrate_schema(&connection)?;
    Ok(connection)
}

pub fn read_state(connection: &Connection) -> Result<StoredState, String> {
    let mut products_statement = connection
        .prepare("SELECT id, name, sku, category, price, stock, unit, icon, tone, tag FROM products ORDER BY name")
        .map_err(|error| error.to_string())?;
    let products = products_statement
        .query_map([], |row| {
            Ok(StoredProduct {
                id: row.get(0)?,
                name: row.get(1)?,
                sku: row.get(2)?,
                category: row.get(3)?,
                price: row.get(4)?,
                stock: row.get(5)?,
                unit: row.get(6)?,
                icon: row.get(7)?,
                tone: row.get(8)?,
                tag: row.get(9)?,
            })
        })
        .map_err(|error| error.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|error| error.to_string())?;

    let mut customer_statement = connection
        .prepare("SELECT id, name, email, phone, tier, visits, lifetime_spend, joined, tone FROM customers ORDER BY name")
        .map_err(|error| error.to_string())?;
    let customers = customer_statement
        .query_map([], |row| {
            Ok(StoredCustomer {
                id: row.get(0)?,
                name: row.get(1)?,
                email: row.get(2)?,
                phone: row.get(3)?,
                tier: row.get(4)?,
                visits: row.get(5)?,
                lifetime_spend: row.get(6)?,
                joined: row.get(7)?,
                tone: row.get(8)?,
            })
        })
        .map_err(|error| error.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|error| error.to_string())?;

    let mut order_statement = connection
        .prepare("SELECT id, code, customer, items_json, subtotal, discount, tax, total, tender, cash_tendered, change_due, status, created_at, cashier FROM orders ORDER BY created_at DESC")
        .map_err(|error| error.to_string())?;
    let orders = order_statement
        .query_map([], |row| {
            let items_json: String = row.get(3)?;
            let items: Vec<StoredOrderItem> =
                serde_json::from_str(&items_json).map_err(|error| {
                    rusqlite::Error::FromSqlConversionFailure(
                        3,
                        rusqlite::types::Type::Text,
                        Box::new(error),
                    )
                })?;
            Ok(StoredOrder {
                id: row.get(0)?,
                code: row.get(1)?,
                customer: row.get(2)?,
                items,
                subtotal: row.get(4)?,
                discount: row.get(5)?,
                tax: row.get(6)?,
                total: row.get(7)?,
                tender: row.get(8)?,
                cash_tendered: row.get(9)?,
                change_due: row.get(10)?,
                status: row.get(11)?,
                created_at: row.get(12)?,
                cashier: row.get(13)?,
            })
        })
        .map_err(|error| error.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|error| error.to_string())?;

    Ok(StoredState {
        products,
        customers,
        orders,
    })
}

pub fn write_state(connection: &mut Connection, state: &StoredState) -> Result<(), String> {
    let transaction = connection
        .transaction()
        .map_err(|error| format!("Could not start a database transaction: {error}"))?;

    transaction
        .execute_batch("DELETE FROM products; DELETE FROM customers; DELETE FROM orders;")
        .map_err(|error| error.to_string())?;

    {
        let mut statement = transaction
            .prepare("INSERT INTO products (id, name, sku, category, price, stock, unit, icon, tone, tag) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)")
            .map_err(|error| error.to_string())?;
        for product in &state.products {
            statement
                .execute(params![
                    product.id,
                    product.name,
                    product.sku,
                    product.category,
                    product.price,
                    product.stock,
                    product.unit,
                    product.icon,
                    product.tone,
                    product.tag,
                ])
                .map_err(|error| error.to_string())?;
        }
    }

    {
        let mut statement = transaction
            .prepare("INSERT INTO customers (id, name, email, phone, tier, visits, lifetime_spend, joined, tone) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)")
            .map_err(|error| error.to_string())?;
        for customer in &state.customers {
            statement
                .execute(params![
                    customer.id,
                    customer.name,
                    customer.email,
                    customer.phone,
                    customer.tier,
                    customer.visits,
                    customer.lifetime_spend,
                    customer.joined,
                    customer.tone,
                ])
                .map_err(|error| error.to_string())?;
        }
    }

    {
        let mut statement = transaction
            .prepare("INSERT INTO orders (id, code, customer, items_json, subtotal, discount, tax, total, tender, cash_tendered, change_due, status, created_at, cashier) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)")
            .map_err(|error| error.to_string())?;
        for order in &state.orders {
            let items = serde_json::to_string(&order.items)
                .map_err(|error| format!("Could not serialize order items: {error}"))?;
            statement
                .execute(params![
                    order.id,
                    order.code,
                    order.customer,
                    items,
                    order.subtotal,
                    order.discount,
                    order.tax,
                    order.total,
                    order.tender,
                    order.cash_tendered,
                    order.change_due,
                    order.status,
                    order.created_at,
                    order.cashier,
                ])
                .map_err(|error| error.to_string())?;
        }
    }

    transaction
        .commit()
        .map_err(|error| format!("Could not commit the session: {error}"))
}

pub fn read_mpesa(connection: &Connection) -> Result<Option<StoredMpesaCredentials>, String> {
    let mut statement = connection
        .prepare("SELECT environment, consumer_key, consumer_secret, business_shortcode, passkey, callback_url FROM mpesa_credentials WHERE id = 1")
        .map_err(|error| error.to_string())?;
    let rows = statement
        .query_map([], |row| {
            Ok(StoredMpesaCredentials {
                environment: row.get(0)?,
                consumer_key: row.get(1)?,
                consumer_secret: row.get(2)?,
                business_shortcode: row.get(3)?,
                passkey: row.get(4)?,
                callback_url: row.get(5)?,
            })
        })
        .map_err(|error| error.to_string())?;
    let mut rows = rows;
    match rows.next() {
        Some(credentials) => Ok(Some(credentials.map_err(|error| error.to_string())?)),
        None => Ok(None),
    }
}

pub fn write_mpesa(
    connection: &mut Connection,
    credentials: &StoredMpesaCredentials,
) -> Result<(), String> {
    connection
        .execute(
            "INSERT INTO mpesa_credentials (id, environment, consumer_key, consumer_secret, business_shortcode, passkey, callback_url)
             VALUES (1, ?1, ?2, ?3, ?4, ?5, ?6)
             ON CONFLICT(id) DO UPDATE SET
                environment = excluded.environment,
                consumer_key = excluded.consumer_key,
                consumer_secret = excluded.consumer_secret,
                business_shortcode = excluded.business_shortcode,
                passkey = excluded.passkey,
                callback_url = excluded.callback_url",
            params![
                credentials.environment,
                credentials.consumer_key,
                credentials.consumer_secret,
                credentials.business_shortcode,
                credentials.passkey,
                credentials.callback_url,
            ],
        )
        .map_err(|error| error.to_string())?;
    Ok(())
}

pub const DISPLAY_CURRENCY_KEY: &str = "display_currency";

pub fn read_setting(connection: &Connection, key: &str) -> Result<Option<String>, String> {
    connection
        .query_row(
            "SELECT value FROM app_settings WHERE key = ?1",
            params![key],
            |row| row.get(0),
        )
        .optional()
        .map_err(|error| error.to_string())
}

pub fn write_setting(connection: &mut Connection, key: &str, value: &str) -> Result<(), String> {
    connection
        .execute(
            "INSERT INTO app_settings (key, value) VALUES (?1, ?2)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            params![key, value],
        )
        .map_err(|error| error.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn load_state(app: AppHandle) -> Result<StoredState, String> {
    let connection = open(&database_path(&app)?)?;
    read_state(&connection)
}

#[tauri::command]
pub fn save_state(app: AppHandle, state: StoredState) -> Result<(), String> {
    let mut connection = open(&database_path(&app)?)?;
    write_state(&mut connection, &state)
}

#[tauri::command]
pub fn database_location(app: AppHandle) -> Result<String, String> {
    Ok(database_path(&app)?.to_string_lossy().to_string())
}

#[tauri::command]
pub fn load_mpesa_credentials(app: AppHandle) -> Result<Option<StoredMpesaCredentials>, String> {
    let connection = open(&database_path(&app)?)?;
    read_mpesa(&connection)
}

#[tauri::command]
pub fn save_mpesa_credentials(
    app: AppHandle,
    credentials: StoredMpesaCredentials,
) -> Result<(), String> {
    let mut connection = open(&database_path(&app)?)?;
    write_mpesa(&mut connection, &credentials)
}

#[tauri::command]
pub fn load_display_currency(app: AppHandle) -> Result<Option<String>, String> {
    let connection = open(&database_path(&app)?)?;
    read_setting(&connection, DISPLAY_CURRENCY_KEY)
}

#[tauri::command]
pub fn save_display_currency(app: AppHandle, currency: String) -> Result<(), String> {
    let mut connection = open(&database_path(&app)?)?;
    write_setting(&mut connection, DISPLAY_CURRENCY_KEY, &currency)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_state() -> StoredState {
        StoredState {
            products: vec![StoredProduct {
                id: "p-01".into(),
                name: "Flat White".into(),
                sku: "COF-001".into(),
                category: "Coffee".into(),
                price: 5.5,
                stock: 84,
                unit: "cups".into(),
                icon: "Coffee".into(),
                tone: "from-amber-100".into(),
                tag: Some("Bestseller".into()),
            }],
            customers: vec![StoredCustomer {
                id: "c-01".into(),
                name: "Amara Okafor".into(),
                email: "amara@example.com".into(),
                phone: "+1 415 220 0184".into(),
                tier: "Gold".into(),
                visits: 62,
                lifetime_spend: 1842.5,
                joined: "2025-03-18".into(),
                tone: "bg-violet-100".into(),
            }],
            orders: vec![StoredOrder {
                id: "o-01".into(),
                code: "MRD-2049".into(),
                customer: "Amara Okafor".into(),
                items: vec![StoredOrderItem {
                    name: "Flat White".into(),
                    quantity: 2,
                    price: 5.5,
                }],
                subtotal: 11.0,
                discount: 0.0,
                tax: 0.91,
                total: 11.91,
                tender: "card".into(),
                cash_tendered: None,
                change_due: None,
                status: "Completed".into(),
                created_at: "2026-11-26T14:22:00".into(),
                cashier: "Alex Morgan".into(),
            }],
        }
    }

    #[test]
    fn state_round_trips_through_sqlite() {
        let mut connection = Connection::open_in_memory().expect("in-memory database");
        connection.execute_batch(SCHEMA).expect("schema");
        let original = sample_state();

        write_state(&mut connection, &original).expect("write");
        let loaded = read_state(&connection).expect("read");

        assert_eq!(loaded, original);
    }

    #[test]
    fn mpesa_credentials_round_trip_and_replace() {
        let mut connection = Connection::open_in_memory().expect("in-memory database");
        connection.execute_batch(SCHEMA).expect("schema");
        assert_eq!(read_mpesa(&connection).expect("read empty"), None);

        let first = StoredMpesaCredentials {
            environment: "sandbox".into(),
            consumer_key: "key-1".into(),
            consumer_secret: "secret-1".into(),
            business_shortcode: "174379".into(),
            passkey: "pass-1".into(),
            callback_url: "https://example.test/callback".into(),
        };
        write_mpesa(&mut connection, &first).expect("first write");
        assert_eq!(read_mpesa(&connection).expect("read first"), Some(first.clone()));

        let second = StoredMpesaCredentials {
            consumer_key: "key-2".into(),
            passkey: "pass-2".into(),
            ..first
        };
        write_mpesa(&mut connection, &second).expect("second write");
        assert_eq!(read_mpesa(&connection).expect("read second"), Some(second));
    }

    #[test]
    fn saving_replaces_previous_state() {
        let mut connection = Connection::open_in_memory().expect("in-memory database");
        connection.execute_batch(SCHEMA).expect("schema");
        let mut state = sample_state();
        write_state(&mut connection, &state).expect("first write");

        state.products.clear();
        state.orders.clear();
        write_state(&mut connection, &state).expect("second write");

        let loaded = read_state(&connection).expect("read");
        assert!(loaded.products.is_empty());
        assert!(loaded.orders.is_empty());
        assert_eq!(loaded.customers.len(), 1);
    }

    #[test]
    fn opening_a_legacy_database_migrates_cash_columns() {
        let path = std::env::temp_dir().join(format!(
            "meridian-legacy-{}-{}.sqlite",
            std::process::id(),
            line!()
        ));
        let _ = std::fs::remove_file(&path);

        {
            let connection = Connection::open(&path).expect("legacy database");
            connection
                .execute_batch(
                    "CREATE TABLE orders (
                        id          TEXT PRIMARY KEY,
                        code        TEXT NOT NULL,
                        customer    TEXT NOT NULL,
                        items_json  TEXT NOT NULL,
                        subtotal    REAL NOT NULL,
                        discount    REAL NOT NULL,
                        tax         REAL NOT NULL,
                        total       REAL NOT NULL,
                        tender      TEXT NOT NULL,
                        status      TEXT NOT NULL,
                        created_at  TEXT NOT NULL,
                        cashier     TEXT NOT NULL
                     );",
                )
                .expect("legacy orders table");
        }

        let mut connection = open(&path).expect("open migrates legacy schema");
        let state = sample_state();
        write_state(&mut connection, &state).expect("write after migration");
        assert_eq!(read_state(&connection).expect("read after migration"), state);
        drop(connection);
        let _ = std::fs::remove_file(&path);
    }

    #[test]
    fn settings_round_trip_and_replace() {
        let mut connection = Connection::open_in_memory().expect("in-memory database");
        connection.execute_batch(SCHEMA).expect("schema");
        assert_eq!(
            read_setting(&connection, DISPLAY_CURRENCY_KEY).expect("read empty"),
            None
        );

        write_setting(&mut connection, DISPLAY_CURRENCY_KEY, "KES").expect("first write");
        assert_eq!(
            read_setting(&connection, DISPLAY_CURRENCY_KEY).expect("read first"),
            Some("KES".to_string())
        );

        write_setting(&mut connection, DISPLAY_CURRENCY_KEY, "JPY").expect("second write");
        assert_eq!(
            read_setting(&connection, DISPLAY_CURRENCY_KEY).expect("read second"),
            Some("JPY".to_string())
        );
    }
}
