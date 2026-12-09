import { useState } from 'react';
import { rollMant, rollMany } from '../lib/dice';

const Q_Dice = [2, 4, 6, 8, 12, 16, 20, 100];
type RollRecord = {
    id: number;
    sides: number;
    dice: number[];
};

export default function Dice() {
    const [sides, setSides] = useState(100);
    const [history, setHistory] = useState<RollRecord[]>([]);
    const [count, setCount] = useState(1);

    function handleRoll(rollsides:number) {
        const dice = rollMany(count, rollsides);
        setHistory([{ id: Date.now(), sides:rollsides, dice }, ...history]);
    }

    return (
        <div>
            {Q_Dice.map((n) => (
                <button key={n} onClick={() => handleRoll(n)} >D{n}</button>
            ))}
            <label>
                掷骰次数:
                <input
                    type="number"
                    min={1}
                    max={20}
                    value={count}
                    onChange={(e) => {
                        const n = Number(e.target.value);
                        if (Number.isNaN(n)) return;
                        setCount(Math.min(Math.max(Math.round(n), 1), 20));
                    }}
                />
            </label>
            <label>
                自定义面数:
                <input
                    type="number"
                    min={1}
                    value={sides}
                    onChange={(e) => {
                        const n = Number(e.target.value);
                        if (Number.isNaN(n)) return;
                        setSides(Math.max(1, Math.round(n)));
                    }}
                ></input>
            </label>
            <button onClick={() => handleRoll(sides)}>点我掷骰</button>
            <p>已掷 {history.length} 组</p>
            <ul>
                {history.map((record) => {
                    const total = record.dice.reduce((sum, v) => sum + v, 0);
                    return (
                        <li key={record.id}>
                            D{record.sides}:{record.dice.join('+')} = {total}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}