import { useState } from 'react';
import { makeGrid } from '../lib/map';//就是讲解石的意思

type Pos = { x: number; y: number };

type Marker = Pos & {
    id: string;
    name: string;
    color: string;
    layerId: string;
}

type Layer = {
    id: string;
    name: string;
    grid: number[][];
    visible: boolean;
};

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
    const [layers, setLayers] = useState<Layer[]>([
        { id: 'layer-1', name: '图层1', grid: makeGrid(10, 10), visible: true },
    ]);
    const [activeLayerId, setActiveLayerId] = useState('layer-1');
    // 所有角色标记：每个标记带自己的 id、名字、颜色、坐标
    const [markers, setMarkers] = useState<Marker[]>([]);
    // 当前选中的角色 id，只在本机使用，不用发给后端
    const [activeMarkerId, setActiveMarkerId] = useState<string | null>(null);
    // 当前点击模式：paint = 画地图，marker = 移动角色
    const [mode, setMode] = useState<'paint' | 'marker'>('paint');

    // 点「应用尺寸」时，按输入的行列数重新生成空白方格阵（这叫点阵吗）
    function applySize() {
        setLayers((prev) => prev.map((l) => ({ ...l, grid: makeGrid(rows, cols) })));
        setMarkers([]);
        setActiveMarkerId(null);
    }
    // 点击某个格子：在 0（白）和 1（黑）之间切换，就是选择的意思，目前没确定美术风格只能这样两面派
    function paint(x: number, y: number) {
        setLayers((prev) =>
            prev.map((l) => {
                if (l.id !== activeLayerId) return l;             // 不是当前层，原样放回
                const newGrid = l.grid.map((row) => [...row]);    // ① 复制当前层的点阵
                newGrid[y][x] = newGrid[y][x] ? 0 : 1;            // ② 翻转这一格
                return { ...l, grid: newGrid };                   // ③ 把新点阵塞回这一层
            })
        );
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
            (m) =>
                m.id !== activeMarkerId &&
                m.layerId === activeLayerId &&
                m.x === x &&
                m.y === y
        );
        if (occupied) return;

        setMarkers((prev) =>
            prev.map((m) =>
                m.id === activeMarkerId
                    ? { ...m, x, y, layerId: activeLayerId }
                    : m
            )
        );
    }

    function addMarker() {
        // 找一个还没被占用的格子，按从上到下、从左到右的顺序
        const occupied = new Set(
            markers
                .filter((m) => m.layerId === activeLayerId)
                .map((m) => `${m.x},${m.y}`)
        );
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
            layerId: activeLayerId,
        };

        setMarkers([...markers, marker]);
        setActiveMarkerId(id);
        setMode('marker');
    }

    function addLayer() {
        const layer: Layer = {
            id: crypto.randomUUID(),
            name: `图层${layers.length + 1}`,
            grid: makeGrid(rows, cols),
            visible: true,
        };
        setLayers([...layers, layer]);
        setActiveLayerId(layer.id);
    }

    function toggleLayerVisible(id: string) {
        setLayers((prev) =>
            prev.map((l) =>
                l.id === id ? { ...l, visible: !l.visible } : l
            )
        );
    }

    function deleteLayer(id: string) {
        if (layers.length <= 1) return;

        const nextLayers = layers.filter((layer) => layer.id !== id);

        const deletedMarkerIds = new Set(
            markers
                .filter((marker) => marker.layerId === id)
                .map((marker) => marker.id)
        );

        setLayers(nextLayers);

        setMarkers((prev) =>
            prev.filter((marker) => marker.layerId !== id)
        );

        if (activeMarkerId && deletedMarkerIds.has(activeMarkerId)) {
            setActiveMarkerId(null);
        }

        if (id === activeLayerId) {
            setActiveLayerId(nextLayers[0].id);
        }
    }
    return (
        <div>
            图层：
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                {layers.map((layer) => (
                    <div key={layer.id}>
                        <input
                            type="checkbox"
                            checked={layer.visible}
                            onChange={() => toggleLayerVisible(layer.id)}
                        />
                        <button
                            onClick={() => setActiveLayerId(layer.id)}
                            style={{
                                fontWeight: layer.id === activeLayerId ? 'bold' : 'normal',
                            }}
                        >
                            {layer.name}
                        </button>
                        <button onClick={() => deleteLayer(layer.id)}>删除</button>
                    </div>
                ))}
                <button onClick={addLayer}>添加图层</button>
            </div>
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
                onChange={(e) => {
                    const markerId = e.target.value || null;
                    setActiveMarkerId(markerId);

                    if (markerId) {
                        const selectedMarker = markers.find(
                            (marker) => marker.id === markerId
                        );

                        if (selectedMarker) {
                            setActiveLayerId(selectedMarker.layerId);
                        }
                    }
                }}
            >
                    <option value="">选择角色</option>
                    {markers.map((m) => (
                        <option key={m.id} value={m.id}>
                            {m.name}（{layers.find((l) => l.id === m.layerId)?.name ?? '未知图层'}）
                        </option>
                    ))}
                </select>

                <button onClick={addMarker}>添加角色</button>

            

            {/* 渲染点阵：外层 map 是「每一行」，内层 map 是「每行的每个格子」 */}
            <div style={{ marginTop: 10 }}>
                {layers[0].grid.map((row, y) => (
                    <div key={y} style={{ display: 'flex' }}>
                        {row.map((_, x) => {
                            const isPainted = layers.some(
                                (l) => l.visible && l.grid[y][x] === 1
                            );
                            const marker = [...markers].reverse().find(
                                (m) =>
                                    m.x === x &&
                                    m.y === y &&
                                    layers.some(
                                        (layer) =>
                                            layer.id === m.layerId && layer.visible
                                    )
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
                                            : isPainted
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