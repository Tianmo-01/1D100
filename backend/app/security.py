from pwdlib import PasswordHash

# recommended() 默认 Argon2id，自带随机盐，同一密码每次结果不同
password_hash = PasswordHash.recommended()
#加密
def hash_password(password: str) -> str:
    return password_hash.hash(password)
#验证
def verify_password(password: str, hashed: str) -> bool:
    try:
        return password_hash.verify(password, hashed)
    except Exception:
        return False
#
from datetime import datetime, timedelta, timezone

import jwt

from app.config import ACCESS_TOKEN_EXPIRE_MINUTES, ALGORITHM, SECRET_KEY


def create_access_token(user_id: int) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),      # PyJWT 要求 sub 是字符串
        "iat": now,
        "exp": now + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict:
    # 自动校验签名和 exp，过期抛 ExpiredSignatureError
    return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])