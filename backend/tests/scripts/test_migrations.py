from tests.utils.database import migrate_test_database, temporary_test_database


def test_alembic_upgrade_head_matches_models() -> None:
    with temporary_test_database() as database:
        migrate_test_database(database, check=True)
