from importlib import import_module
from logging.config import fileConfig
from pathlib import Path

from alembic import context
from sqlalchemy import engine_from_config, pool

from app import modules
from app.core.config import settings
from app.core.database import Base

config = context.config

assert config.config_file_name is not None
fileConfig(config.config_file_name)

# Register domain tables even when their routers aren't loaded by the API.
for root in modules.__path__:
    for model_file in sorted(Path(root).glob("*/models.py")):
        import_module(f"app.modules.{model_file.parent.name}.models")

target_metadata = Base.metadata


def get_url() -> str:
    if config.attributes.get("sqlalchemy.url"):
        return str(config.attributes["sqlalchemy.url"])
    return str(settings.SQLALCHEMY_DATABASE_URI)


def run_migrations_offline() -> None:
    context.configure(
        url=get_url(),
        target_metadata=target_metadata,
        literal_binds=True,
        compare_type=True,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    configuration = config.get_section(config.config_ini_section)
    assert configuration is not None
    configuration["sqlalchemy.url"] = get_url()
    connectable = engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
