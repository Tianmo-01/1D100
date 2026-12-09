import { useEffect, useState, type FormEvent } from 'react';
import { authApi } from '../api/client';
import { useAuth } from './AuthContext';

interface RegisterPageProps {
    onSwitch: () => void;
}

export function RegisterPage({ onSwitch }: RegisterPageProps) {
    const { register } = useAuth();
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [sending, setSending] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const [codeSentTo, setCodeSentTo] = useState('');

    useEffect(() => {
        if (cooldown <= 0) return;

        const timer = window.setTimeout(() => {
            setCooldown((value) => (value > 0 ? value - 1 : 0));
        }, 1000);

        return () => window.clearTimeout(timer);
    }, [cooldown]);

    function handleEmailChange(value: string) {
        setEmail(value);

        if (codeSentTo && value.trim().toLowerCase() !== codeSentTo) {
            setCode('');
            setNotice('');
            setCooldown(0);
            setCodeSentTo('');
        }
    }

    async function handleSendCode() {
        setError('');
        setNotice('');

        const target = email.trim();
        if (!target) {
            setError('请先填写邮箱');
            return;
        }

        setSending(true);
        try {
            const data = await authApi.sendEmailCode(target);
            setCodeSentTo(target.toLowerCase());
            setCooldown(data.resend_after);
            setNotice(
                `验证码已发送到 ${target}，${Math.floor(
                    data.expires_in / 60,
                )} 分钟内有效`,
            );
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : '验证码发送失败，请稍后重试',
            );
        } finally {
            setSending(false);
        }
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError('');

        if (password !== confirmPassword) {
            setError('两次输入的密码不一致');
            return;
        }

        if (!/^\d{6}$/.test(code)) {
            setError('请输入 6 位数字验证码');
            return;
        }

        setSubmitting(true);
        try {
            await register({
                username: username.trim(),
                email: email.trim(),
                code,
                password,
            });
        } catch (err) {
            setError(
                err instanceof Error ? err.message : '注册失败，请稍后重试',
            );
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <h1>注册 1D100</h1>
            <p>创建账号，保存你的角色和设定</p>

            {error && <p role="alert">{error}</p>}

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
                邮箱
                <input
                    type="email"
                    value={email}
                    onChange={(event) => handleEmailChange(event.target.value)}
                    autoComplete="email"
                    maxLength={254}
                    required
                />
            </label>

            <label>
                邮箱验证码
                <div>
                    <input
                        value={code}
                        onChange={(event) =>
                            setCode(
                                event.target.value
                                    .replace(/\D/g, '')
                                    .slice(0, 6),
                            )
                        }
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        pattern="[0-9]{6}"
                        required
                    />
                    <button
                        type="button"
                        onClick={handleSendCode}
                        disabled={sending || cooldown > 0 || !email.trim()}
                    >
                        {sending
                            ? '发送中...'
                            : cooldown > 0
                              ? `${cooldown} 秒后重发`
                              : '获取验证码'}
                    </button>
                </div>
                {notice && <small>{notice}</small>}
            </label>

            <label>
                密码
                <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                />
                <small>至少 8 位</small>
            </label>

            <label>
                确认密码
                <input
                    type="password"
                    value={confirmPassword}
                    onChange={(event) =>
                        setConfirmPassword(event.target.value)
                    }
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                />
            </label>

            <button type="submit" disabled={submitting}>
                {submitting ? '注册中...' : '注册'}
            </button>

            <button type="button" onClick={onSwitch}>
                已有账号？去登录
            </button>
        </form>
    );
}
