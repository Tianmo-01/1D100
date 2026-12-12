import type { User } from '../api/client';

// 前端演示账号：仅用于未启动后端时的界面验收。
// 正式上线前请删除此文件，并移除登录页的演示登录入口。
export const DEMO_ACCOUNT = {
    username: 'demo',
    password: 'demo1234',
} as const;

export const DEMO_TOKEN = '1d100-demo-token';

export const DEMO_USER: User = {
    id: 0,
    username: DEMO_ACCOUNT.username,
    email: 'demo@1d100.local',
    email_verified_at: '2026-01-01T00:00:00',
    created_at: '2026-01-01T00:00:00',
};

export function isDemoAccount(username: string, password: string): boolean {
    return (
        username.trim().toLowerCase() === DEMO_ACCOUNT.username &&
        password === DEMO_ACCOUNT.password
    );
}

export function isDemoUser(user: User): boolean {
    return user.id === DEMO_USER.id;
}
