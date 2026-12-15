import { useState } from "react";
import type { GameSystem, Setkind } from "../types/system";
import { addSet } from "../lib/template";

interface Props {
    system: GameSystem;
    onChange: (next: GameSystem) => void;
}

const KIND_LABEL: Record<Setkind, string> = {
    points:'点数集',
    tags:'标签集',
    text:'文本集',
};

export default function GmEditor({system,onChange}: Props) {
    const [selectedId, setSelectId] = useState<string>(system.sets[0]?.id ?? '');
    const [showNew, setShowNew] = useState(false);
    const [newName, setNewName] = useState('');
    const [newKind, setNewKind] = useState<Setkind>('points');
    const [newSingle, setNewSingle] = useState(false);

    const selected = system.sets.find(s => s.id === selectedId);

    function confirmNew() {
        const next = addSet(system, newKind, newName.trim() || '未命名集', newSingle);
        onChange(next);
        setSelectId(next.sets[next.sets.length - 1].id);
        setShowNew(false);
    }

    return(
        <div style={{ display:'flex', gap:20}}>
            <section style={{ flex: 1 }}>
                {selected ? (
                    <>
                        <h2>{selected.name}</h2>
                        <p>类型:{KIND_LABEL[selected.kind]}</p>
                    </>
                ):(
                    <p>请选中一个集</p>
                )}
            </section>

            <aside style={{ width: 240, borderLeft: '1px solid #999', paddingLeft: 14}}>
                <h3>集设置</h3>

                <button
                    onClick={() => {
                        setNewName('新建集');
                        setNewKind('points');
                        setNewSingle(false);
                        setShowNew(true);
                    }}
                >新建集</button>

                <ul style={{ listStyle: 'none', padding: 0}}>
                    {system.sets.map(s => (
                        <li
                            key={s.id}
                            onClick={() => setSelectId(s.id)}
                            style={{
                                cursor: 'pointer',
                                padding: '4px 6px',
                                background: s.id === selectedId ? '#eee' : 'transparent',
                            }}
                        >
                            {s.name}
                            <span style={{ float: 'right', color: '#888' }}>{KIND_LABEL[s.kind]}</span>
                        </li>
                    ))}
                </ul>
            </aside>
                        {showNew && (
                <div style={{
                    position: 'fixed', inset: 0, background: 'rgba(0,0,0,.35)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                    <div style={{ background: '#fff', padding: 20, borderRadius: 8, width: 360 }}>
                        <h3 style={{ marginTop: 0 }}>新建集</h3>

                        <div style={{ marginBottom: 10 }}>
                            <div>集名称</div>
                            <input
                                value={newName}
                                onChange={e => setNewName(e.target.value)}
                                style={{ width: '100%' }}
                            />
                        </div>

                        <div style={{ marginBottom: 10 }}>
                            <div>集类型</div>
                            <select
                                value={newKind}
                                onChange={e => setNewKind(e.target.value as Setkind)}
                            >
                                <option value="points">点数集</option>
                                <option value="tags">标签集</option>
                                <option value="text">文本集</option>
                            </select>
                        </div>

                        {newKind === 'points' && (
                            <label style={{ display: 'block', marginBottom: 12 }}>
                                <input
                                    type="checkbox"
                                    checked={newSingle}
                                    onChange={e => setNewSingle(e.target.checked)}
                                />
                                是否作为单点数集
                            </label>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                            <button onClick={() => setShowNew(false)}>取消</button>
                            <button onClick={confirmNew}>确定</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}