import { useEffect, useState, type FormEvent } from 'react';
import { adminApi, type AdminUserPage } from '../api/client';
import { errorMessage, formatDate } from '../utils/format';
import Pagination from './Pagination';

const PAGE_SIZE = 20;

export default function AdminUsers() {
    const [queryInput, setQueryInput] = useState('');
    const [query, setQuery] = useState('');
    const [page, setPage] = useState(1);
    const [data, setData] = useState<AdminUserPage | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError('');

        adminApi
            .users({ query, page, pageSize: PAGE_SIZE })
            .then((result) => {
                if (!cancelled) setData(result);
            })
            .catch((err: unknown) => {
                if (!cancelled) {
                    setError(
                        errorMessage(err, '用户列表加载失败，请稍后重试'),
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [query, page, reloadKey]);

    function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setQuery(queryInput.trim());
        setPage(1);
    }

    return (
        <section className="panel">
            <div className="panel-head user-table-head">
                <h2>用户列表</h2>
                <form className="search-form" onSubmit={handleSearch}>
                    <input
                        value={queryInput}
                        onChange={(event) => setQueryInput(event.target.value)}
                        placeholder="搜索用户名或邮箱"
                        aria-label="搜索用户名或邮箱"
                    />
                    <button
                        type="submit"
                        className="button button-secondary"
                    >
                        搜索
                    </button>
                </form>
            </div>

            {loading && <div className="loading-state">正在加载用户…</div>}

            {!loading && error && (
                <div className="error-state">
                    <p>{error}</p>
                    <button
                        type="button"
                        className="button button-secondary"
                        onClick={() => setReloadKey((value) => value + 1)}
                    >
                        重新加载
                    </button>
                </div>
            )}

            {!loading && !error && data && (
                <>
                    {data.items.length === 0 ? (
                        <div className="empty-state">
                            <p>没有找到匹配的用户</p>
                        </div>
                    ) : (
                        <div className="table-scroll">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>用户名</th>
                                        <th>邮箱</th>
                                        <th>角色</th>
                                        <th>注册时间</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.items.map((row) => (
                                        <tr key={row.id}>
                                            <td>{row.username}</td>
                                            <td>{row.email ?? '未绑定'}</td>
                                            <td>
                                                {row.role === 'admin'
                                                    ? '管理员'
                                                    : '普通用户'}
                                            </td>
                                            <td>
                                                {formatDate(row.created_at)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <Pagination
                        page={data.page}
                        pageSize={data.page_size}
                        total={data.total}
                        onChange={setPage}
                    />
                </>
            )}
        </section>
    );
}
