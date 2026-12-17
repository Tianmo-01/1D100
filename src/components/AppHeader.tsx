import type { User } from '../api/client';

export type AppView = 'dice' | 'character' | 'chat' | 'map' | 'profile';

interface AppHeaderProps {
    user: User;
    view: AppView;
    onNavigate: (view: AppView) => void;
    onLogout: () => void;
}

export default function AppHeader({
    user,
    view,
    onNavigate,
    onLogout,
}: AppHeaderProps) {
    const isAdmin = user.role === 'admin';

    return (
        <header className="app-header">
            <div className="header-inner">
                <button
                    type="button"
                    className="brand"
                    onClick={() => onNavigate('dice')}
                >
                    <span className="brand-name">1D100</span>
                </button>

                <nav className="main-nav" aria-label="主导航">
                    <button
                        type="button"
                        className={view === 'dice' ? 'active' : ''}
                        aria-current={view === 'dice' ? 'page' : undefined}
                        onClick={() => onNavigate('dice')}
                    >
                        掷骰
                    </button>
                    <button
                        type="button"
                        className={view === 'character' ? 'active' : ''}
                        aria-current={view === 'character' ? 'page' : undefined}
                        onClick={() => onNavigate('character')}
                    >
                        车卡
                    </button>
                    <button
                        type="button"
                        className={view === 'chat' ? 'active' : ''}
                        aria-current={view === 'chat' ? 'page' : undefined}
                        onClick={() => onNavigate('chat')}
                    >
                        对话
                    </button>
                    <button
                        type="button"
                        className={view === 'map' ? 'active' : ''}
                        aria-current={view === 'map' ? 'page' : undefined}
                        onClick={() => onNavigate('map')}
                    >
                        地图
                    </button>
                    <button
                        type="button"
                        className={view === 'profile' ? 'active' : ''}
                        aria-current={view === 'profile' ? 'page' : undefined}
                        onClick={() => onNavigate('profile')}
                    >
                        个人中心
                    </button>
                </nav>

                <div className="user-menu">
                    <span
                        className={`role-badge ${
                            isAdmin ? 'role-admin' : 'role-user'
                        }`}
                    >
                        {isAdmin ? '管理员' : '普通用户'}
                    </span>
                    <span className="header-username">{user.username}</span>
                    <button
                        type="button"
                        className="button button-ghost header-logout"
                        onClick={onLogout}
                    >
                        退出
                    </button>
                </div>
            </div>
        </header>
    );
}
