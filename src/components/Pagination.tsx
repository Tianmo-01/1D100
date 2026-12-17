interface PaginationProps {
    page: number;
    pageSize: number;
    total: number;
    disabled?: boolean;
    onChange: (page: number) => void;
}

export default function Pagination({
    page,
    pageSize,
    total,
    disabled = false,
    onChange,
}: PaginationProps) {
    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    if (total === 0) return null;

    return (
        <div className="pagination">
            <button
                type="button"
                className="button button-ghost"
                disabled={disabled || page <= 1}
                onClick={() => onChange(page - 1)}
            >
                上一页
            </button>
            <span>
                第 {page} / {totalPages} 页 · 共 {total} 条
            </span>
            <button
                type="button"
                className="button button-ghost"
                disabled={disabled || page >= totalPages}
                onClick={() => onChange(page + 1)}
            >
                下一页
            </button>
        </div>
    );
}
