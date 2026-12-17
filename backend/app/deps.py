from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt.exceptions import InvalidTokenError

from app.db import get_db
from app.security import decode_access_token

# auto_error=False：缺少 token 时返回 None，由我们自己决定返回什么错误
bearer_scheme = HTTPBearer(auto_error=False)


def unauthorized(detail: str = "登录已失效，请重新登录") -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db=Depends(get_db),
):
    # 1. 没带 Authorization 头
    if credentials is None:
        raise unauthorized("未登录")

    # 2. 解码并校验 token
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = int(payload["sub"])
    except (InvalidTokenError, KeyError, TypeError, ValueError):
        # 过期、签名不对、格式错误、sub 缺失或不是数字，都归为登录失效
        raise unauthorized()

    # 3. 用 token 里的 id 查当前用户
    with db.cursor() as cur:
        cur.execute(
            """
            SELECT
                id,
                username,
                email,
                email_verified_at,
                `role`,
                last_login_at,
                created_at
            FROM users
            WHERE id = %s
            """,
            (user_id,),
        )
        user = cur.fetchone()

    # 4. token 有效但用户已被删除
    if user is None:
        raise unauthorized()

    return user


def require_admin(current_user=Depends(get_current_user)):
    """管理接口统一在服务端校验角色，前端隐藏入口不能代替权限检查。"""
    if current_user["role"] != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="需要管理员权限",
        )
    return current_user