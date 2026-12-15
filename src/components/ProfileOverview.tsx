import { useEffect, useState } from 'react';
import {
    profileApi,
    type ProfileOverview as ProfileOverviewData,
} from '../api/client';
import { errorMessage, formatDuration } from '../utils/format';

export default function ProfileOverview() {
    const [data, setData] = useState<ProfileOverviewData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError('');

        profileApi
            .overview()
            .then((result) => {
                if (!cancelled) setData(result);
            })
            .catch((err: unknown) => {
                if (!cancelled) {
                    setError(
                        errorMessage(err, '个人概览加载失败，请稍后重试'),
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [reloadKey]);

    if (loading) {
        return (
            <div className="panel">
                <div className="loading-state">正在加载…</div>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="panel">
                <div className="error-state">
                    <p>{error || '个人概览加载失败'}</p>
                    <button
                        type="button"
                        className="button button-secondary"
                        onClick={() => setReloadKey((value) => value + 1)}
                    >
                        重新加载
                    </button>
                </div>
            </div>
        );
    }

    const statCards = [
        { label: '参与跑图', value: data.stats.joined, tone: 'joined' },
        { label: '主持跑图', value: data.stats.hosted, tone: 'hosted' },
        { label: '已完成', value: data.stats.finished, tone: 'finished' },
        {
            label: '累计时长',
            value: formatDuration(data.stats.total_minutes),
            tone: 'time',
            compact: true,
        },
    ];

    return (
        <div className="stat-grid">
            {statCards.map((card) => (
                <article
                    className={`stat-card tone-${card.tone}`}
                    key={card.label}
                >
                    <span>{card.label}</span>
                    <strong className={card.compact ? 'compact' : ''}>
                        {card.value}
                    </strong>
                </article>
            ))}
        </div>
    );
}
