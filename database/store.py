"""SQLite-backed persistent database store for MakeMyThali."""

from datetime import datetime
import json
import os
import sqlite3
from typing import Any, Dict, List

_DATETIME_PREFIX = "__dt__:"


def get_db_path(project_root: str) -> str:
    env_path = (os.environ.get("DATABASE_PATH") or "").strip()
    if env_path:
        return env_path if os.path.isabs(env_path) else os.path.join(project_root, env_path)
    return os.path.join(project_root, "database", "makemythali.db")


def _encode_value(obj: Any) -> Any:
    if isinstance(obj, datetime):
        return f"{_DATETIME_PREFIX}{obj.isoformat()}"
    if isinstance(obj, list):
        return [_encode_value(v) for v in obj]
    if isinstance(obj, dict):
        return {k: _encode_value(v) for k, v in obj.items()}
    return obj


def _decode_value(obj: Any) -> Any:
    if isinstance(obj, str) and obj.startswith(_DATETIME_PREFIX):
        try:
            return datetime.fromisoformat(obj[len(_DATETIME_PREFIX):])
        except ValueError:
            return obj
    if isinstance(obj, list):
        return [_decode_value(v) for v in obj]
    if isinstance(obj, dict):
        return {k: _decode_value(v) for k, v in obj.items()}
    return obj


def _connect(db_path: str) -> sqlite3.Connection:
    os.makedirs(os.path.dirname(db_path), exist_ok=True)
    conn = sqlite3.connect(db_path, check_same_thread=False, timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA synchronous=NORMAL")
    return conn


def init_schema(db_path: str) -> None:
    with _connect(db_path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS food_items (
                id TEXT PRIMARY KEY,
                data TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS thali_components (
                id TEXT PRIMARY KEY,
                data TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS offers (
                id TEXT PRIMARY KEY,
                data TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS orders (
                id TEXT PRIMARY KEY,
                created_at TEXT,
                data TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                data TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS app_config (
                key TEXT PRIMARY KEY,
                data TEXT NOT NULL
            );
            """
        )


def _read_table(conn: sqlite3.Connection, table: str) -> List[dict]:
    rows = conn.execute(f"SELECT data FROM {table}").fetchall()
    return [_decode_value(json.loads(r["data"])) for r in rows]


def _write_table(conn: sqlite3.Connection, table: str, items: List[dict]) -> None:
    conn.execute(f"DELETE FROM {table}")
    for item in items:
        item_id = str(item.get("_id") or "")
        encoded = json.dumps(_encode_value(item))
        if table == "orders":
            created = item.get("created_at")
            created_str = created.isoformat() if isinstance(created, datetime) else str(created or "")
            conn.execute(
                "INSERT OR REPLACE INTO orders (id, created_at, data) VALUES (?, ?, ?)",
                (item_id, created_str, encoded),
            )
        else:
            conn.execute(
                f"INSERT OR REPLACE INTO {table} (id, data) VALUES (?, ?)",
                (item_id, encoded),
            )


def load_all_data(db_path: str, defaults: Dict[str, Any]) -> Dict[str, Any]:
    """
    Initialize schema, seed missing tables from defaults ONLY on first-ever run,
    and return persisted collections + home_screen_config.
    """
    init_schema(db_path)
    result: Dict[str, Any] = {}
    with _connect(db_path) as conn:
        init_row = conn.execute(
            "SELECT data FROM app_config WHERE key = ?", ("db_initialized",)
        ).fetchone()
        already_seeded = init_row is not None

        for table in ("food_items", "thali_components", "offers", "orders", "users"):
            rows = _read_table(conn, table)
            if not rows and not already_seeded and defaults.get(table):
                _write_table(conn, table, defaults[table])
                rows = _read_table(conn, table)
            result[table] = rows

        cfg_row = conn.execute(
            "SELECT data FROM app_config WHERE key = ?", ("home_screen_config",)
        ).fetchone()
        if cfg_row:
            persisted_cfg = _decode_value(json.loads(cfg_row["data"]))
            merged_cfg = dict(defaults["home_screen_config"])
            merged_cfg.update(persisted_cfg)
            result["home_screen_config"] = merged_cfg
        else:
            default_cfg = defaults["home_screen_config"]
            conn.execute(
                "INSERT OR REPLACE INTO app_config (key, data) VALUES (?, ?)",
                ("home_screen_config", json.dumps(_encode_value(default_cfg))),
            )
            result["home_screen_config"] = default_cfg

        if not already_seeded:
            conn.execute(
                "INSERT OR REPLACE INTO app_config (key, data) VALUES (?, ?)",
                ("db_initialized", json.dumps({"seeded_at": datetime.now().isoformat()})),
            )
        conn.commit()
    return result


def save_all_data(db_path: str, payload: Dict[str, Any]) -> None:
    init_schema(db_path)
    with _connect(db_path) as conn:
        for table in ("food_items", "thali_components", "offers", "orders", "users"):
            if table in payload:
                _write_table(conn, table, payload[table])
        if "home_screen_config" in payload:
            conn.execute(
                "INSERT OR REPLACE INTO app_config (key, data) VALUES (?, ?)",
                ("home_screen_config", json.dumps(_encode_value(payload["home_screen_config"]))),
            )


def save_home_config(db_path: str, config: dict) -> None:
    init_schema(db_path)
    with _connect(db_path) as conn:
        conn.execute(
            "INSERT OR REPLACE INTO app_config (key, data) VALUES (?, ?)",
            ("home_screen_config", json.dumps(_encode_value(config))),
        )


def upsert_record(db_path: str, table: str, record: dict) -> None:
    init_schema(db_path)
    item_id = str(record.get("_id") or "")
    encoded = json.dumps(_encode_value(record))
    with _connect(db_path) as conn:
        if table == "orders":
            created = record.get("created_at")
            created_str = created.isoformat() if isinstance(created, datetime) else str(created or "")
            conn.execute(
                "INSERT OR REPLACE INTO orders (id, created_at, data) VALUES (?, ?, ?)",
                (item_id, created_str, encoded),
            )
        else:
            conn.execute(
                f"INSERT OR REPLACE INTO {table} (id, data) VALUES (?, ?)",
                (item_id, encoded),
            )


def delete_record(db_path: str, table: str, record_id: str) -> None:
    init_schema(db_path)
    with _connect(db_path) as conn:
        conn.execute(f"DELETE FROM {table} WHERE id = ?", (str(record_id),))
