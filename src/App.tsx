import { useState } from 'react';
import Dice from './components/Dice';
import LoginForm from './components/LoginForm';
import RegisterForm from './components/RegisterForm';
import ResetPasswordForm from './components/ResetPasswordForm';
import type { User } from './api/client';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { isDemoUser } from './auth/demoAccount';

type AuthMode = 'login' | 'register' | 'reset';

function MainApp({ user, onLogout }: { user: User; onLogout: () => void }) {
    return (
        <div>
            <header>
                <h1>1D100--多功能网页跑团小工具</h1>
                <p>车卡、地图、对话、骰子，一起搞定</p>
                <p>
                    当前用户：{user.username}
                    {isDemoUser(user) && <span>（演示账号）</span>}
                    <button type="button" onClick={onLogout}>
                        退出登录
                    </button>
                </p>
            </header>

            <Dice />
        </div>
    );
}

function AuthGate() {
    const { user, initializing, logout } = useAuth();
    const [mode, setMode] = useState<AuthMode>('login');
    const [notice, setNotice] = useState('');

    function switchMode(next: AuthMode) {
        setMode(next);
        setNotice('');
    }

    function handleLogout() {
        logout();
        switchMode('login');
    }

    if (initializing) {
        return <p>正在恢复登录状态...</p>;
    }

    if (user) {
        return <MainApp user={user} onLogout={handleLogout} />;
    }

    if (mode === 'register') {
        return <RegisterForm onSwitch={() => switchMode('login')} />;
    }

    if (mode === 'reset') {
        return (
            <ResetPasswordForm
                onSwitch={() => switchMode('login')}
                onSuccess={() => {
                    setMode('login');
                    setNotice('密码已重置，请使用新密码登录');
                }}
            />
        );
    }

    return (
        <LoginForm
            onSwitch={() => switchMode('register')}
            onForgotPassword={() => switchMode('reset')}
            notice={notice}
        />
    );
}

export default function App() {
    return (
        <AuthProvider>
            <AuthGate />
        </AuthProvider>
    );
}
