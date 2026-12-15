//占位实现：个人中心，等真正的页面到位后同名覆盖

import type { User } from "../api/client";

export default function PersonalCenter({user}:{user:User})
{
    return(
        <section>
            <h2>个人中心</h2>
            <p>用户名：{user.username}</p>
            <p style={{ color:'#888' }}>占位页面，等真正的个人中心到位后替换。</p>
        </section>
    );
}
