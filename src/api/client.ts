const TOKEN_KEY = '1d100_token';

export interface User {
    id: number;
    username: string;
    email: string | null;
    email_verified_at: string | null;
    created_at: string;
}

export interface LoginResponse {
    access_token: string;
    token_type: string;
    expires_in: number;
    user: User;
}

export interface SendEmailCodeResponse {
    expires_in: number;
    resend_after: number;
}

export interface RegisterInput {
    username: string;
    email: string;
    code: string;
    password: string;
}

export interface ResetPasswordInput {
    email: string;
    code: string;
    newPassword: string;
}

export class ApiError extends Error {
    status: number;

    constructor(message: string, status: number) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

export function getToken(): string | null {
    return sessionStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
    sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
    sessionStorage.removeItem(TOKEN_KEY);
}

function extractErrorMessage(data: unknown, status: number): string {
    if (data && typeof data === 'object' && 'detail' in data) {
        const detail = (data as { detail: unknown }).detail;

        if (typeof detail === 'string') {
            return detail;
        }

        if (Array.isArray(detail)) {
            return '输入内容不合法，请检查表单';
        }
    }

    return `请求失败（${status}）`;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers);

    if (init.body !== undefined && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }

    const token = getToken();
    if (token) {
        headers.set('Authorization', `Bearer ${token}`);
    }

    let res: Response;
    try {
        res = await fetch(`/api${path}`, { ...init, headers });
    } catch {
        throw new ApiError('无法连接服务器，请稍后重试', 0);
    }

    if (!res.ok) {
        const data: unknown = await res.json().catch(() => null);
        throw new ApiError(
            extractErrorMessage(data, res.status),
            res.status,
        );
    }

    if (res.status === 204) {
        return undefined as T;
    }

    return res.json() as Promise<T>;
}

export const authApi = {
    sendEmailCode(email: string): Promise<SendEmailCodeResponse> {
        return request<SendEmailCodeResponse>('/auth/email-code', {
            method: 'POST',
            body: JSON.stringify({ email }),
        });
    },

    register(input: RegisterInput): Promise<User> {
        return request<User>('/auth/register', {
            method: 'POST',
            body: JSON.stringify(input),
        });
    },

    sendPasswordResetCode(email: string): Promise<SendEmailCodeResponse> {
        return request<SendEmailCodeResponse>('/auth/password-reset-code', {
            method: 'POST',
            body: JSON.stringify({ email }),
        });
    },

    resetPassword(input: ResetPasswordInput): Promise<void> {
        return request<void>('/auth/password-reset', {
            method: 'POST',
            body: JSON.stringify({
                email: input.email,
                code: input.code,
                new_password: input.newPassword,
            }),
        });
    },

    login(username: string, password: string): Promise<LoginResponse> {
        return request<LoginResponse>('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username, password }),
        });
    },

    me(): Promise<User> {
        return request<User>('/auth/me');
    },
};
