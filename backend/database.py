import sqlite3
import os
from pathlib import Path

DB_PATH = Path(__file__).parent / "lifeos.db"


def get_db() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init_db():
    conn = get_db()
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS checkins (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            date        TEXT NOT NULL UNIQUE,
            created_at  TEXT NOT NULL DEFAULT (datetime('now')),
            updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS habit_entries (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            checkin_id  INTEGER NOT NULL REFERENCES checkins(id) ON DELETE CASCADE,
            domain      TEXT NOT NULL CHECK(domain IN ('salud','foco','dinero','contenido')),
            question_key TEXT NOT NULL,
            value_bool  INTEGER,
            value_num   REAL,
            created_at  TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS domain_scores (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            checkin_id  INTEGER NOT NULL REFERENCES checkins(id) ON DELETE CASCADE,
            domain      TEXT NOT NULL CHECK(domain IN ('salud','foco','dinero','contenido')),
            score       REAL NOT NULL,
            xp_earned   INTEGER NOT NULL DEFAULT 0,
            created_at  TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS domain_levels (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            domain      TEXT NOT NULL UNIQUE CHECK(domain IN ('salud','foco','dinero','contenido')),
            level       INTEGER NOT NULL DEFAULT 1,
            xp          INTEGER NOT NULL DEFAULT 0,
            xp_to_next  INTEGER NOT NULL DEFAULT 100,
            updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS level_history (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            domain      TEXT NOT NULL,
            new_level   INTEGER NOT NULL,
            date        TEXT NOT NULL DEFAULT (date('now')),
            created_at  TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS streaks (
            id                  INTEGER PRIMARY KEY AUTOINCREMENT,
            current_streak      INTEGER NOT NULL DEFAULT 0,
            longest_streak      INTEGER NOT NULL DEFAULT 0,
            last_checkin_date   TEXT,
            updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS finance_entries (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            month       TEXT NOT NULL,
            type        TEXT NOT NULL CHECK(type IN ('ingreso','gasto','bot_pnl')),
            amount      REAL NOT NULL,
            category    TEXT NOT NULL DEFAULT '',
            description TEXT NOT NULL DEFAULT '',
            created_at  TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS finance_goals (
            id              INTEGER PRIMARY KEY AUTOINCREMENT,
            name            TEXT NOT NULL,
            target_amount   REAL NOT NULL,
            current_amount  REAL NOT NULL DEFAULT 0,
            deadline        TEXT,
            created_at      TEXT NOT NULL DEFAULT (datetime('now')),
            updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS tasks (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            title       TEXT NOT NULL,
            due_date    TEXT,
            completed   INTEGER NOT NULL DEFAULT 0,
            project_id  INTEGER REFERENCES projects(id) ON DELETE SET NULL,
            created_at  TEXT NOT NULL DEFAULT (datetime('now')),
            updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS projects (
            id              INTEGER PRIMARY KEY AUTOINCREMENT,
            name            TEXT NOT NULL,
            current_milestone TEXT NOT NULL DEFAULT '',
            progress_pct    REAL NOT NULL DEFAULT 0,
            created_at      TEXT NOT NULL DEFAULT (datetime('now')),
            updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS push_subscriptions (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            endpoint    TEXT NOT NULL UNIQUE,
            p256dh      TEXT NOT NULL,
            auth        TEXT NOT NULL,
            active      INTEGER NOT NULL DEFAULT 1,
            created_at  TEXT NOT NULL DEFAULT (datetime('now'))
        );
    """)

    # Seed domain_levels if empty
    existing = conn.execute("SELECT COUNT(*) FROM domain_levels").fetchone()[0]
    if existing == 0:
        conn.executemany(
            "INSERT INTO domain_levels (domain, level, xp, xp_to_next) VALUES (?, 1, 0, 100)",
            [("salud",), ("foco",), ("dinero",), ("contenido",)]
        )

    # Seed streaks if empty
    if conn.execute("SELECT COUNT(*) FROM streaks").fetchone()[0] == 0:
        conn.execute("INSERT INTO streaks (current_streak, longest_streak) VALUES (0, 0)")

    conn.commit()
    conn.close()
