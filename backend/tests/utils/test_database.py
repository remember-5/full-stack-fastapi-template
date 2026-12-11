from unittest.mock import MagicMock, patch

import pytest
from psycopg import sql
from sqlalchemy import URL
from sqlalchemy.engine import make_url

from tests.utils.database import (
    TemporaryDatabase,
    migrate_test_database,
    temporary_test_database,
)


def test_cleanup_opens_a_new_connection_after_test_failure() -> None:
    create_connection = MagicMock()
    drop_connection = MagicMock()
    with (
        patch(
            "tests.utils.database.psycopg.connect",
            side_effect=[create_connection, drop_connection],
        ) as connect,
        pytest.raises(ValueError, match="test failure"),
        temporary_test_database() as database,
    ):
        create_connection.__exit__.assert_called_once()
        assert connect.call_count == 1
        raise ValueError("test failure")

    assert connect.call_count == 2
    assert connect.call_args_list[0] == connect.call_args_list[1]
    drop_connection.__enter__.return_value.execute.assert_called_once_with(
        sql.SQL("DROP DATABASE {}").format(sql.Identifier(database.name))
    )


def test_migration_refuses_unexpected_database_before_running_alembic() -> None:
    database = TemporaryDatabase(
        "app_test_expected",
        URL.create("postgresql+psycopg", database="app_test_expected"),
    )
    engine = MagicMock()
    engine.connect.return_value.__enter__.return_value.scalar.return_value = "app"

    with (
        patch("tests.utils.database.create_engine", return_value=engine),
        patch("tests.utils.database.command.upgrade") as upgrade,
        pytest.raises(
            RuntimeError, match="Expected test database 'app_test_expected', got 'app'"
        ),
    ):
        migrate_test_database(database)

    upgrade.assert_not_called()
    engine.dispose.assert_called_once()


def test_migration_passes_temporary_database_url_to_alembic() -> None:
    database = TemporaryDatabase(
        "app_test_expected",
        URL.create(
            "postgresql+psycopg",
            username="test_user",
            password="test@password%",
            database="app_test_expected",
        ),
    )
    engine = MagicMock()
    connection = engine.connect.return_value.__enter__.return_value
    connection.scalar.return_value = database.name

    with (
        patch("tests.utils.database.create_engine", return_value=engine),
        patch("tests.utils.database.command.upgrade") as upgrade,
        patch("tests.utils.database.command.check") as check,
    ):
        migrate_test_database(database, check=True)

    config, revision = upgrade.call_args.args
    assert revision == "head"
    assert make_url(config.attributes["sqlalchemy.url"]) == database.url
    check.assert_called_once_with(config)
