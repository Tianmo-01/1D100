import { useState, type FormEvent } from 'react';
import { useAuth } from '../auth/AuthContext';
import AuthCard from './AuthCard';

interface LoginFormProps {
    onSwitch: () => void;
    onForgotPassword: () => void;
    notice?: string;
}

export default function LoginForm({
    onSwitch,
    onForgotPassword,
    notice,
}: LoginFormProps) {
    const { login, loginAsDemo } = useAuth();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError('');
        setSubmitting(true);

        try {
            await login(username.trim(), password);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : '登录失败，请稍后重试',
            );
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <AuthCard
            title="登录 1D100"
            subtitle="登录后继续你的跑团旅程"
            error={error}
            notice={notice}
            submitting={submitting}
            submitText="登录"
            submittingText="登录中..."
            switchText="还没有账号？去注册"
            onSwitch={onSwitch}
            onSubmit={handleSubmit}
            footer={
                <section>
                    <hr />
                    <p>
                        演示账号：<strong>demo</strong> /{' '}
                        <strong>demo1234</strong>
                    </p>
                    <button type="button" onClick={loginAsDemo}>
                        演示登录（无需后端）
                    </button>
                </section>
            }
        >
            <label>
                用户名
                <input
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    autoComplete="username"
                    maxLength={32}
                    required
                    autoFocus
                />
            </label>

            <label>
                密码
                <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
                    required
                />
            </label>

            <button type="button" onClick={onForgotPassword}>
                忘记密码？
            </button>
        </AuthCard>
    );
}
