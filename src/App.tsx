import Dice from './components/Dice';
import Chat from './components/Chat';

export default function App() {
    return (
        <div>
            <h1>1D100--多功能网页跑团小工具</h1>
            <p>车卡、地图、对话、骰子，一起搞定</p>
            <Dice></Dice>
            <Chat isGM></Chat>
        </div>
    );
}
