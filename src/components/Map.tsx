import { useState } from 'react';
import { makeGrid } from '../lib/map';//就是讲解石的意思

type Pos = { x: number; y: number };

export default function Map() {
    // 尺寸：行数 = 长，列数 = 宽
    const [rows, setRows] = useState(10);
    const [cols, setCols] = useState(10);
    // 点阵：二维数组，0 = 空格，1 = 已画
    const [grid, setGrid] = useState<number[][]>(() => makeGrid(10, 10));
    // 玩家位置：同一时间只存一个坐标，null = 还没放玩家
    const [player, setPlayer] = useState<Pos | null>(null);
    // 当前点击模式：paint = 画地图，player = 标记玩家
    const [mode, setMode] = useState<'paint' | 'player'>('paint');

    // 点「应用尺寸」时，按输入的行列数重新生成空白方格阵（这叫点阵吗）
    function applySize() {
        setGrid(makeGrid(rows, cols));
        setPlayer(null);
    }
    // 点击某个格子：在 0（白）和 1（黑）之间切换，就是选择的意思，目前没确定美术风格只能这样两面派
    function paint(x: number, y: number) {
        const newGrid = grid.map((row) => [...row]);  // ① 复制整个网格
        newGrid[y][x] = newGrid[y][x] ? 0 : 1;         // ② 翻转这一格
        setGrid(newGrid);                              // ③ 存回去
    }
    // 根据当前模式，决定这次点击是标记还是移动玩家
    function handleCellClick(x: number, y: number) {
        if (mode === 'paint') {
            paint(x, y);
        } else {
            setPlayer({ x, y });
        }
    }

    return (
        <div>
            <h2>地图</h2>

            <div>
                宽（列数）：
                <input
                    type="number"
                    min={10}
                    max={100}
                    value={cols}
                    onChange={(e) => setCols(Number(e.target.value))}
                />
                长（行数）：
                <input
                    type="number"
                    min={10}
                    max={100}
                    value={rows}
                    onChange={(e) => setRows(Number(e.target.value))}
                />
                <button onClick={applySize}>应用尺寸</button>
                <button onClick={() => setMode('player')}>标记玩家</button>
                <button onClick={() => setMode('paint')}>画地图</button>

            </div>

            {/* 渲染点阵：外层 map 是「每一行」，内层 map 是「每行的每个格子」 */}
            <div style={{ marginTop: 10 }}>
                {grid.map((row, y) => (
                    <div key={y} style={{ display: 'flex' }}>
                        {row.map((cell, x) => (
                            <div
                                key={x}
                                onClick={() => handleCellClick(x, y)}
                                style={{
                                    width: 20,
                                    height: 20,
                                    background:
                                        player && player.x === x && player.y === y
                                    ? 'red' :
                                    cell ? 'black' : 'white',
                                    border: '1px solid #ccc',
                                    boxSizing: 'border-box',
                                }}
                            />
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}