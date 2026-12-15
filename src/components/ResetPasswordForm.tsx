//占位实现：重置密码表单，等真正的页面到位后同名覆盖

interface Props
{
    onSwitch:() => void;
    onSuccess:() => void;
}

export default function ResetPasswordForm({onSwitch,onSuccess}:Props)
{
    return(
        <section>
            <h2>重置密码</h2>
            <p style={{ color:'#888' }}>占位页面，等真正的重置密码表单到位后替换。</p>
            <button onClick={onSuccess}>模拟重置成功</button>
            <button onClick={onSwitch}>返回登录</button>
        </section>
    );
}
