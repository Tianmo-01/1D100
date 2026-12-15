//占位实现：登录表单，等真正的页面到位后同名覆盖

interface Props
{
    onSwitch:() => void;
    onForgotPassword:() => void;
    notice?:string;
}

export default function LoginForm({onSwitch,onForgotPassword,notice}:Props)
{
    return(
        <section>
            <h2>登录</h2>
            {notice && <p>{notice}</p>}
            <p style={{ color:'#888' }}>占位页面，等真正的登录表单到位后替换。</p>
            <button onClick={onSwitch}>去注册</button>
            <button onClick={onForgotPassword}>忘记密码</button>
        </section>
    );
}
