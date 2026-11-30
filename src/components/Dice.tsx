import { useState } from 'react';

export default function Dice() {
    const [result, setResult] = useState<number | null>(null);
    const [history, setHistory] = useState<number[]>([]);

    function handleRoll() {
        const roll = Math.floor(Math.random() * 6) + 1;
        setResult(roll);
        setHistory([roll, ...history]);
    }

    return (
        <div>
            <button onClick={handleRoll}>掷一个D6</button>
            <p>{result === null ? "点击掷骰" : `点数为${result}`}</p>
            <p>已掷 {history.length} 次</p>
            <ul>
                {history.map((roll, i) => (
                    <li key={i}>{roll}</li>
                ))}
            </ul>
        </div>
    );
}