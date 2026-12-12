import type { FormEvent, ReactNode } from 'react';

interface AuthCardProps {
    title: string;
    subtitle: string;
    error: string;
    notice?: string;
    submitting: boolean;
    submitText: string;
    submittingText: string;
    switchText: string;
    onSwitch: () => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    footer?: ReactNode;
    children: ReactNode;
}

export default function AuthCard({
    title,
    subtitle,
    error,
    notice,
    submitting,
    submitText,
    submittingText,
    switchText,
    onSwitch,
    onSubmit,
    footer,
    children,
}: AuthCardProps) {
    return (
        <form onSubmit={onSubmit}>
            <h1>{title}</h1>
            <p>{subtitle}</p>

            {notice && <p role="status">{notice}</p>}
            {error && <p role="alert">{error}</p>}

            {children}

            <button type="submit" disabled={submitting}>
                {submitting ? submittingText : submitText}
            </button>

            <button type="button" onClick={onSwitch}>
                {switchText}
            </button>

            {footer}
        </form>
    );
}
