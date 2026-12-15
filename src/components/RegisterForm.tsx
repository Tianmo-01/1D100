//占位实现：注册表单，等真正的页面到位后同名覆盖

export default function RegisterForm({onSwitch}:{onSwitch:() => void})
{
    return(
        <section>
            <h2>注册</h2>
            <p style={{ color:'#888' }}>占位页面，等真正的注册表单到位后替换。</p>
            <button onClick={onSwitch}>返回登录</button>
        </section>
    );
}
