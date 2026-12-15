//占位实现：顶部导航，等真正的 AppHeader 到位后同名覆盖

import type { User } from "../api/client";

export type AppView = 'dice' | 'personal' | 'character';

const VIEW_LABEL:Record<AppView,string> = {
    dice:'骰子',
    character:'车卡',
    personal:'个人中心',
};

interface Props
{
    user:User;
    view:AppView;
    onNavigate:(next:AppView) => void;
    onLogout:() => void;
}

export default function AppHeader({user,view,onNavigate,onLogout}:Props)
{
    return(
        <header
            style={{
                display:'flex',
                alignItems:'center',
                gap:8,
                padding:'8px 12px',
                borderBottom:'1px solid #ddd',
            }}
        >
            <strong>1D100</strong>

            {(Object.keys(VIEW_LABEL) as AppView[]).map(k => (
                <button
                    key={k}
                    onClick={() => onNavigate(k)}
                    style={{ fontWeight:view === k? 'bold' : 'normal' }}
                >
                    {VIEW_LABEL[k]}
                </button>
            ))}

            <span style={{ marginLeft:'auto' }}>{user.username}</span>
            <button onClick={onLogout}>退出登录</button>
        </header>
    );
}
