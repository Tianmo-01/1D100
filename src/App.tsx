import { useState } from 'react';
import Dice from './components/Dice';
import Chat from './components/Chat';
import LoginForm from './components/LoginForm';
import RegisterForm from './components/RegisterForm';
import ResetPasswordForm from './components/ResetPasswordForm';
import AppHeader, { type AppView } from './components/AppHeader';
import PersonalCenter from './components/PersonalCenter';
import SheetApp from './components/SheetApp';
import Map from './components/Map';
import type { User } from './api/client';
import { AuthProvider, useAuth } from './auth/AuthContext';

type AuthMode = 'login' | 'register' | 'reset';

function MainApp({ user, onLogout }: { user: User; onLogout: () => void }) {
    const [view, setView] = useState<AppView>('dice');

    return (
        <div className="app-shell">
            <AppHeader
                user={user}
                view={view}
                onNavigate={setView}
                onLogout={onLogout}
            />

            <main className="app-main">
                {view === 'dice' ? (
                    <Dice />
                ) : view === 'character' ? (
                    <SheetApp />
                ) : view === 'chat' ? (
                    <Chat isGM={user.role === 'admin'}></Chat>
                ) : view === 'map' ? (
                    <Map />
                ) : (
                    <PersonalCenter user={user} />
                )}
            </main>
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
