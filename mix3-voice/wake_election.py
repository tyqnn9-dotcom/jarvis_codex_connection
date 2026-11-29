"""Coordinate independently running Android listeners on the same Windows PC."""

from contextlib import contextmanager
import sqlite3
import time
from uuid import uuid4


COLLECT_SECONDS = 0.42
LEASE_SECONDS = 4.0


class WakeElection:
    def __init__(self, path):
        self.connection = sqlite3.connect(path, timeout=2)
        with self.connection:
            self.connection.execute("""
                CREATE TABLE IF NOT EXISTS wake (
                    id INTEGER PRIMARY KEY CHECK (id = 1),
                    deadline REAL NOT NULL, expires REAL NOT NULL,
                    best TEXT NOT NULL, strength REAL NOT NULL
                )
            """)
        self.winner = None
        self.next_renewal = 0.0

    def close(self):
        self.connection.close()

    @contextmanager
    def transaction(self):
        with self.connection:
            self.connection.execute("BEGIN IMMEDIATE")
            yield

    def offer(self, strength):
        candidate = uuid4().hex
        with self.transaction():
            now = time.monotonic()
            row = self.connection.execute(
                "SELECT deadline, expires, strength FROM wake WHERE id = 1"
            ).fetchone()
            if row is None or not now < row[1] <= now + COLLECT_SECONDS + LEASE_SECONDS:
                deadline = now + COLLECT_SECONDS
                self.connection.execute(
                    "INSERT OR REPLACE INTO wake VALUES (1, ?, ?, ?, ?)",
                    (deadline, deadline + LEASE_SECONDS, candidate, strength),
                )
            else:
                deadline, _, best_strength = row
                if now >= deadline:
                    return False
                if strength > best_strength:
                    self.connection.execute(
                        "UPDATE wake SET best = ?, strength = ? WHERE id = 1",
                        (candidate, strength),
                    )

        time.sleep(max(0, deadline - time.monotonic()))
        row = self.connection.execute("SELECT best, expires FROM wake WHERE id = 1").fetchone()
        if row is None or row[0] != candidate or time.monotonic() >= row[1]:
            return False
        self.winner = candidate
        self.next_renewal = 0.0
        return True

    def renew(self):
        now = time.monotonic()
        if self.winner is None:
            return False
        if now < self.next_renewal:
            return True
        with self.connection:
            updated = self.connection.execute(
                "UPDATE wake SET expires = ? WHERE id = 1 AND best = ? AND expires > ?",
                (now + LEASE_SECONDS, self.winner, now),
            )
        if updated.rowcount:
            self.next_renewal = now + 1.0
            return True
        self.winner = None
        return False

    def release(self):
        if self.winner is None:
            return
        with self.transaction():
            self.connection.execute("DELETE FROM wake WHERE id = 1 AND best = ?", (self.winner,))
        self.winner = None
        self.next_renewal = 0.0
