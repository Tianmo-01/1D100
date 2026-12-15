import { useState, type FormEvent } from 'react';
import { useAuth } from '../auth/AuthContext';
import AuthCard from './AuthCard';
import EmailCodeField from './EmailCodeField';

interface RegisterFormProps {
    onSwitch: () => void;
}

export default function RegisterForm({ onSwitch }: RegisterFormProps) {
    const { register } = useAuth();
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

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
        <AuthCard
            title="注册 1D100"
            subtitle="创建账号，保存你的角色和设定"
            error={error}
            submitting={submitting}
            submitText="注册"
            submittingText="注册中..."
            switchText="已有账号？去登录"
            onSwitch={onSwitch}
            onSubmit={handleSubmit}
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

            <EmailCodeField
                email={email}
                code={code}
                onEmailChange={setEmail}
                onCodeChange={setCode}
                onError={setError}
            />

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
        </AuthCard>
    );
}
