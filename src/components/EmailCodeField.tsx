import { useEffect, useState } from 'react';
import { authApi, type SendEmailCodeResponse } from '../api/client';

interface EmailCodeFieldProps {
    email: string;
    code: string;
    onEmailChange: (value: string) => void;
    onCodeChange: (value: string) => void;
    onError: (message: string) => void;
    sendCode?: (email: string) => Promise<SendEmailCodeResponse>;
}

export default function EmailCodeField({
    email,
    code,
    onEmailChange,
    onCodeChange,
    onError,
    sendCode = authApi.sendEmailCode,
}: EmailCodeFieldProps) {
    const [sending, setSending] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const [notice, setNotice] = useState('');
    const [codeSentTo, setCodeSentTo] = useState('');

    useEffect(() => {
        if (cooldown <= 0) return;

        const timer = window.setTimeout(() => {
            setCooldown((value) => (value > 0 ? value - 1 : 0));
        }, 1000);

        return () => window.clearTimeout(timer);
    }, [cooldown]);

    function handleEmailChange(value: string) {
        onEmailChange(value);

        if (codeSentTo && value.trim().toLowerCase() !== codeSentTo) {
            onCodeChange('');
            setNotice('');
            setCooldown(0);
            setCodeSentTo('');
        }
    }

    async function handleSendCode() {
        onError('');
        setNotice('');

        const target = email.trim();
        if (!target) {
            onError('请先填写邮箱');
            return;
        }

        setSending(true);
        try {
            const data = await sendCode(target);
            setCodeSentTo(target.toLowerCase());
            setCooldown(data.resend_after);
            setNotice(
                `验证码已发送到 ${target}，${Math.floor(
                    data.expires_in / 60,
                )} 分钟内有效`,
            );
        } catch (err) {
            onError(
                err instanceof Error
                    ? err.message
                    : '验证码发送失败，请稍后重试',
            );
        } finally {
            setSending(false);
        }
    }

    return (
        <>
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
                <div className="code-row">
                    <input
                        value={code}
                        onChange={(event) =>
                            onCodeChange(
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
                        className="button button-secondary"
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
        </>
    );
}
