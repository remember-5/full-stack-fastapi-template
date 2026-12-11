"""Manage temporary PostgreSQL databases for pytest."""

from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from uuid import uuid4

import psycopg
from alembic import command
from alembic.config import Config
from psycopg import sql
from psycopg.conninfo import make_conninfo
from sqlalchemy import URL, Connection, create_engine, text
from sqlalchemy.pool import NullPool

from app.core.config import settings


@dataclass(frozen=True)
class TemporaryDatabase:
    name: str
    url: URL


def verify_test_connection(connection: Connection, expected_database: str) -> None:
    actual_database = connection.scalar(text("SELECT current_database()"))
    if actual_database != expected_database:
        raise RuntimeError(
            f"Expected test database {expected_database!r}, got {actual_database!r}"
        )


@contextmanager
def temporary_test_database() -> Iterator[TemporaryDatabase]:
    database_name = f"app_test_{uuid4().hex}"
    if database_name == settings.POSTGRES_DB:
        raise RuntimeError(
            "The generated test database matches the application database"
        )

    identifier = sql.Identifier(database_name)
    database_url = URL.create(
        "postgresql+psycopg",
        username=settings.POSTGRES_USER,
        password=settings.POSTGRES_PASSWORD,
        host=settings.POSTGRES_SERVER,
        port=settings.POSTGRES_PORT,
        database=database_name,
    )
    maintenance_conninfo = make_conninfo(
        dbname="postgres",
        host=settings.POSTGRES_SERVER,
        port=settings.POSTGRES_PORT,
        user=settings.POSTGRES_USER,
        password=settings.POSTGRES_PASSWORD,
    )
    # CREATE fails on a collision. Only a successful CREATE enters cleanup.
    with psycopg.connect(maintenance_conninfo, autocommit=True) as maintenance:
        maintenance.execute(
            sql.SQL("CREATE DATABASE {} TEMPLATE template0").format(identifier)
        )

    try:
        yield TemporaryDatabase(database_name, database_url)
    finally:
        try:
            with psycopg.connect(maintenance_conninfo, autocommit=True) as maintenance:
                maintenance.execute(sql.SQL("DROP DATABASE {}").format(identifier))
        except psycopg.Error as exc:
            raise RuntimeError(
                f"Failed to remove temporary database {database_name!r}"
            ) from exc


def migrate_test_database(database: TemporaryDatabase, *, check: bool = False) -> None:
    engine = create_engine(database.url, poolclass=NullPool)
    try:
        with engine.connect() as connection:
            verify_test_connection(connection, database.name)
    finally:
        engine.dispose()

    config = Config("alembic.ini")
    config.attributes["sqlalchemy.url"] = database.url.render_as_string(
        hide_password=False
    )
    command.upgrade(config, "head")
    if check:
        command.check(config)
