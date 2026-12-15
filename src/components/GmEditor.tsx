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

    const selected = system.sets.find(s => s.id === selectedId);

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
                        const next = addSet(system, 'points', '新建集');
                        onChange(next);
                        setSelectId(next.sets[next.sets.length - 1].id);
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
        </div>
    );
}