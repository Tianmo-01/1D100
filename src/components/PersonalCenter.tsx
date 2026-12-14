import { useState } from 'react';
import type { User } from '../api/client';
import AdminUsers from './AdminUsers';
import ProfileCard from './ProfileCard';
import ProfileOverview from './ProfileOverview';

type Section = 'overview' | 'admin-users';

export default function PersonalCenter({ user }: { user: User }) {
    const [section, setSection] = useState<Section>('overview');
    const isAdmin = user.role === 'admin';

    const sections: Array<{ value: Section; label: string }> = [
        { value: 'overview', label: '概览' },
        ...(isAdmin
            ? [{ value: 'admin-users' as const, label: '用户列表' }]
            : []),
    ];

    return (
        <div className="page-wrap personal-page">
            <div className="page-title">
                <h1>个人中心</h1>
            </div>

            <div className="personal-layout">
                <div className="personal-sidebar">
                    <ProfileCard user={user} />

                    <nav className="side-nav" aria-label="个人中心导航">
                        {sections.map((item) => (
                            <button
                                type="button"
                                className={
                                    section === item.value ? 'active' : ''
                                }
                                aria-current={
                                    section === item.value
                                        ? 'page'
                                        : undefined
                                }
                                key={item.value}
                                onClick={() => setSection(item.value)}
                            >
                                {item.label}
                            </button>
                        ))}
                    </nav>
                </div>

                <main className="personal-content">
                    {section === 'admin-users' && isAdmin ? (
                        <AdminUsers />
                    ) : (
                        <ProfileOverview />
                    )}
                </main>
            </div>
        </div>
    );
}
