import asyncio
from concurrent.futures import ThreadPoolExecutor

from pwdlib import PasswordHash

password_hash = PasswordHash.recommended()
# Bound memory-intensive Argon2 work independently of other blocking I/O.
_password_workers = ThreadPoolExecutor(max_workers=4, thread_name_prefix="argon2")


async def verify_password(plain_password: str, hashed_password: str) -> bool:
    return await asyncio.get_running_loop().run_in_executor(
        _password_workers, password_hash.verify, plain_password, hashed_password
    )


async def get_password_hash(password: str) -> str:
    return await asyncio.get_running_loop().run_in_executor(
        _password_workers, password_hash.hash, password
    )
