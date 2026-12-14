import type { User } from '../api/client';
import { formatDate, formatDateTime } from '../utils/format';

export default function ProfileCard({ user }: { user: User }) {
    const isAdmin = user.role === 'admin';
    const verified = user.email_verified_at !== null;

    return (
        <aside className={`profile-card ${isAdmin ? 'is-admin' : ''}`}>
            <div className="profile-title">
                <h2>{user.username}</h2>
                <span
                    className={`role-badge ${
                        isAdmin ? 'role-admin' : 'role-user'
                    }`}
                >
                    {isAdmin ? '管理员' : '普通用户'}
                </span>
            </div>

            <dl className="profile-meta">
                <div>
                    <dt>邮箱</dt>
                    <dd>
                        {user.email ?? '未绑定'}
                        {user.email && (
                            <span
                                className={`verify-dot ${
                                    verified ? 'is-verified' : ''
                                }`}
                            >
                                {verified ? '已验证' : '未验证'}
                            </span>
                        )}
                    </dd>
                </div>
                <div>
                    <dt>加入时间</dt>
                    <dd>{formatDate(user.created_at)}</dd>
                </div>
                <div>
                    <dt>最近登录</dt>
                    <dd>{formatDateTime(user.last_login_at)}</dd>
                </div>
            </dl>
        </aside>
    );
}
