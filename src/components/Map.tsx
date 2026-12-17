import { useState } from 'react';
import { makeGrid } from '../lib/map';//就是讲解石的意思

type Pos = { x: number; y: number };

type Marker = Pos & {
    id: string;
    name: string;
    color: string;
}

const MARKER_COLORS = [
    '#e53935', // 红色是毁灭
    '#1e88e5', // 蓝色是冷漠
    '#43a047', // 绿色是伪装
    '#fb8c00', // 橙色是愤怒
    '#8e24aa', // 紫色是神秘
    '#00897b', // 青色是虚无
];

export default function Map() {
    // 尺寸：行数 = 长，列数 = 宽
    const [rows, setRows] = useState(10);
    const [cols, setCols] = useState(10);
    // 点阵：二维数组，0 = 空格，1 = 已画
    const [grid, setGrid] = useState<number[][]>(() => makeGrid(10, 10));
    // 所有角色标记：每个标记带自己的 id、名字、颜色、坐标
    const [markers, setMarkers] = useState<Marker[]>([]);
    // 当前选中的角色 id，只在本机使用，不用发给后端
    const [activeMarkerId, setActiveMarkerId] = useState<string | null>(null);
    // 当前点击模式：paint = 画地图，marker = 移动角色
    const [mode, setMode] = useState<'paint' | 'marker'>('paint');

    // 点「应用尺寸」时，按输入的行列数重新生成空白方格阵（这叫点阵吗）
    function applySize() {
        setGrid(makeGrid(rows, cols));
        setMarkers([]);
        setActiveMarkerId(null);
    }
    // 点击某个格子：在 0（白）和 1（黑）之间切换，就是选择的意思，目前没确定美术风格只能这样两面派
    function paint(x: number, y: number) {
        const newGrid = grid.map((row) => [...row]);  // ① 复制整个网格
        newGrid[y][x] = newGrid[y][x] ? 0 : 1;         // ② 翻转这一格
        setGrid(newGrid);                              // ③ 存回去
    }
    // 根据当前模式，决定这次点击是画地图还是移动选中的角色
    function handleCellClick(x: number, y: number) {
        if (mode === 'paint') {
            paint(x, y);
            return;
        }

        if (!activeMarkerId) return;

        // 先定规则：一个格子只能放一个角色
        const occupied = markers.some(
            (m) => m.id !== activeMarkerId && m.x === x && m.y === y
        );
        if (occupied) return;

        setMarkers((prev) =>
            prev.map((m) =>
                m.id === activeMarkerId ? { ...m, x, y } : m
            )
        );
    }

    function addMarker() {
        // 找一个还没被占用的格子，按从上到下、从左到右的顺序
        const occupied = new Set(markers.map((m) => `${m.x},${m.y}`));
        let pos: Pos | null = null;

        for (let y = 0; y < rows && !pos; y++) {
            for (let x = 0; x < cols; x++) {
                if (!occupied.has(`${x},${y}`)) {
                    pos = { x, y };
                    break;
                }
            }
        }

        if (!pos) return; // 格子全满了，不添加

        const id = crypto.randomUUID();
        const marker: Marker = {
            id,
            name: `角色${markers.length + 1}`,
            color: MARKER_COLORS[markers.length % MARKER_COLORS.length],
            x: pos.x,
            y: pos.y,
        };

        setMarkers([...markers, marker]);
        setActiveMarkerId(id);
        setMode('marker');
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
                <button onClick={() => setMode('paint')}>画地图</button>
                <button onClick={() => setMode('marker')}>移动角色</button>

                <select
                    value={activeMarkerId ?? ''}
                    onChange={(e) => setActiveMarkerId(e.target.value || null)}
                >
                    <option value="">选择角色</option>
                    {markers.map((m) => (
                        <option key={m.id} value={m.id}>
                            {m.name}
                        </option>
                    ))}
                </select>

                <button onClick={addMarker}>添加角色</button>

            </div>

            {/* 渲染点阵：外层 map 是「每一行」，内层 map 是「每行的每个格子」 */}
            <div style={{ marginTop: 10 }}>
                {grid.map((row, y) => (
                    <div key={y} style={{ display: 'flex' }}>
                        {row.map((cell, x) => {
                            const marker = markers.find(
                                (m) => m.x === x && m.y === y
                            );

                            return (
                                <div
                                    key={x}
                                    onClick={() => handleCellClick(x, y)}
                                    style={{
                                        width: 20,
                                        height: 20,
                                        background: marker
                                            ? marker.color
                                            : cell
                                                ? 'black'
                                                : 'white',
                                        border: '1px solid #ccc',
                                        boxSizing: 'border-box',
                                    }}
                                />
                            );
                        })}
                    </div>
                ))}
            </div>
        </div>
    );
}