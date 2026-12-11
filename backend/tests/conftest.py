from collections.abc import AsyncGenerator

import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.pool import NullPool

from app.core.config import settings
from app.core.database import get_session
from app.main import app
from app.modules.users import service as users_service
from app.modules.users.schemas import UserCreate
from tests.utils.database import (
    TemporaryDatabase,
    migrate_test_database,
    temporary_test_database,
    verify_test_connection,
)


@pytest_asyncio.fixture(scope="session")
async def prepared_database() -> AsyncGenerator[TemporaryDatabase]:
    with temporary_test_database() as database:
        migrate_test_database(database)
        engine = create_async_engine(database.url, poolclass=NullPool)
        try:
            async with AsyncSession(engine) as session, session.begin():
                connection = await session.connection()
                await connection.run_sync(verify_test_connection, database.name)
                await users_service.create_user(
                    session,
                    UserCreate(
                        email=settings.FIRST_SUPERUSER,
                        username="admin",
                        full_name="admin",
                        password=settings.FIRST_SUPERUSER_PASSWORD,
                        is_superuser=True,
                    ),
                )
        finally:
            await engine.dispose()
        yield database


@pytest_asyncio.fixture
async def db(prepared_database: TemporaryDatabase) -> AsyncGenerator[AsyncSession]:
    engine = create_async_engine(prepared_database.url, poolclass=NullPool)
    try:
        async with engine.connect() as connection:
            transaction = await connection.begin()
            try:
                await connection.run_sync(
                    verify_test_connection, prepared_database.name
                )
                async with AsyncSession(
                    bind=connection,
                    expire_on_commit=False,
                    join_transaction_mode="create_savepoint",
                ) as session:
                    yield session
            finally:
                await transaction.rollback()
    finally:
        await engine.dispose()


@pytest_asyncio.fixture
async def client(db: AsyncSession) -> AsyncGenerator[AsyncClient]:
    async def override_get_session() -> AsyncGenerator[AsyncSession]:
        try:
            yield db
            await db.commit()
        except Exception:
            await db.rollback()
            raise

    app.dependency_overrides[get_session] = override_get_session
    transport = ASGITransport(app=app)
    try:
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            yield client
    finally:
        app.dependency_overrides.pop(get_session, None)


@pytest_asyncio.fixture
async def superuser_token_headers(client: AsyncClient) -> dict[str, str]:
    response = await client.post(
        f"{settings.API_V1_STR}/login/access-token",
        data={
            "username": settings.FIRST_SUPERUSER,
            "password": settings.FIRST_SUPERUSER_PASSWORD,
        },
    )
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest_asyncio.fixture
async def normal_user_token_headers(
    client: AsyncClient, db: AsyncSession
) -> dict[str, str]:
    password = "normalpassword"
    user = await users_service.get_by_username(db, "normal_user")
    if not user:
        await users_service.create_user(
            db,
            UserCreate(
                email=settings.EMAIL_TEST_USER,
                username="normal_user",
                password=password,
            ),
        )
    else:
        user.email = str(settings.EMAIL_TEST_USER)
        await users_service.set_password(db, user, password)
    await db.commit()

    response = await client.post(
        f"{settings.API_V1_STR}/login/access-token",
        data={"username": settings.EMAIL_TEST_USER, "password": password},
    )
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
