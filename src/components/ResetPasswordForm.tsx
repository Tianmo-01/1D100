import { useState, type FormEvent } from 'react';
import { authApi } from '../api/client';
import AuthCard from './AuthCard';
import EmailCodeField from './EmailCodeField';

interface ResetPasswordFormProps {
    onSwitch: () => void;
    onSuccess: () => void;
}

export default function ResetPasswordForm({
    onSwitch,
    onSuccess,
}: ResetPasswordFormProps) {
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
            await authApi.resetPassword({
                email: email.trim(),
                code,
                newPassword: password,
            });
            onSuccess();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : '密码重置失败，请稍后重试',
            );
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <AuthCard
            title="找回密码"
            subtitle="通过邮箱验证码重置你的密码"
            error={error}
            submitting={submitting}
            submitText="重置密码"
            submittingText="重置中..."
            switchText="想起密码了？去登录"
            onSwitch={onSwitch}
            onSubmit={handleSubmit}
        >
            <EmailCodeField
                email={email}
                code={code}
                onEmailChange={setEmail}
                onCodeChange={setCode}
                onError={setError}
                sendCode={authApi.sendPasswordResetCode}
            />

            <label>
                新密码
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
                确认新密码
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
