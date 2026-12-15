import { useState } from "react";
import type { GameSet, GameSystem, Setkind, Tag, TextItem, Variable } from "../types/system";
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
    const [draft, setDraft] = useState<GameSet | null>(
    system.sets[0] ? structuredClone(system.sets[0]) : null,);
    const [selectedId, setSelectId] = useState<string>(system.sets[0]?.id ?? '');
    const [showNew, setShowNew] = useState(false);
    const [newName, setNewName] = useState('');
    const [newKind, setNewKind] = useState<Setkind>('points');
    const [newSingle, setNewSingle] = useState(false);
    const [pickSet, setPickSet] = useState<Record<string, string>>({});
    const [menu, setMenu] = useState<{ x: number; y: number; setId: string } | null>(null);
    const [clipboard, setClipboard] = useState<GameSet | null>(null);

    const selected = system.sets.find(s => s.id === selectedId);
    const dirty = !!draft && !!selected && JSON.stringify(draft) !== JSON.stringify(selected);

    function selectSet(id: string) {
        if (dirty && !window.confirm('有未保存的修改，确定放弃吗？')) return;
        const s = system.sets.find(x => x.id === id);
        setSelectId(id);
        setDraft(s ? structuredClone(s) : null);
    }

    function copySet() {
        if (!menu) return;
        const s = system.sets.find(x => x.id === menu.setId);
        if (s) setClipboard(structuredClone(s));
        setMenu(null);
    }

    function pasteSet() {
        if (!clipboard) return;
        const copy: GameSet = {
            ...structuredClone(clipboard),
            id: 'set_' + Math.random().toString(36).slice(2, 8),
            name: clipboard.name + ' 副本',
        };
        const next = { ...system, sets: [...system.sets, copy] };
        onChange(next);
        setSelectId(copy.id);
        setDraft(structuredClone(copy));
        setMenu(null);
    }

    function deleteSet() {
        if (!menu) return;
        const id = menu.setId;
        if (!window.confirm('确定删除这个集吗？')) return;
        const next = { ...system, sets: system.sets.filter(s => s.id !== id) };
        onChange(next);
        if (id === selectedId) {
            const first = next.sets[0];
            setSelectId(first ? first.id : '');
            setDraft(first ? structuredClone(first) : null);
        }
        setMenu(null);
    }

    function saveDraft() {
     if (!draft) return;
        onChange({ ...system, sets: system.sets.map(s => (s.id === draft.id ? draft : s)) });
    }

    function cancelDraft() {
        if (!selected) return;
        setDraft(structuredClone(selected));
    }

    function confirmNew() {
        const next = addSet(system, newKind, newName.trim() || '未命名集', newSingle);
        onChange(next);
        setSelectId(next.sets[next.sets.length - 1].id);
        setShowNew(false);
        setDraft(structuredClone(next.sets[next.sets.length - 1]));
    }

    function updateDraftVar(index: number, patch: Partial<Variable>) {
        if (!draft || draft.kind !== 'points') return;
        setDraft({
            ...draft,
            variables: draft.variables.map((v, i) => (i === index ? { ...v, ...patch } : v)),
        });
    }

    function updateDraftTag(index: number, patch: Partial<Tag>) {
        if (!draft || draft.kind !== 'tags') return;
        setDraft({
            ...draft,
            tags: draft.tags.map((t, i) => (i === index ? { ...t, ...patch } : t)),
        });
    }

    function updateDraftItem(index: number, patch: Partial<TextItem>) {
        if (!draft || draft.kind !== 'text') return;
        setDraft({
            ...draft,
            items: draft.items.map((it, i) => (i === index ? { ...it, ...patch } : it)),
        });
    }

    function addExclude(tagIndex: number, target: string) {
        if (!draft || draft.kind !== 'tags' || !target) return;
        const tag = draft.tags[tagIndex];
        if (!tag) return;
        const excludes = tag.excludes ?? [];
        if (excludes.includes(target)) return;
        updateDraftTag(tagIndex, { excludes: [...excludes, target] });
    }

    function addEffect(tagIndex: number, variableId: string) {
        if (!draft || draft.kind !== 'tags' || !variableId) return;
        const tag = draft.tags[tagIndex];
        if (!tag) return;
        updateDraftTag(tagIndex, { effects: [...(tag.effects ?? []), { variableId, delta: 1 }] });
    }

    function setEffectDelta(tagIndex: number, effectIndex: number, delta: number) {
        if (!draft || draft.kind !== 'tags') return;
        const tag = draft.tags[tagIndex];
        if (!tag) return;
        updateDraftTag(tagIndex, {
            effects: (tag.effects ?? []).map((e, i) => (i === effectIndex ? { ...e, delta } : e)),
        });
    }

    function setCost(tagIndex: number, variable: string) {
        if (!draft || draft.kind !== 'tags' || !variable) return;
        updateDraftTag(tagIndex, { cost: { variable, up: 1 } });
    }

    return(
        <div style={{ display:'flex', gap:20}} onClick={() => menu && setMenu(null)}>
            <section style={{ flex: 1 }}>
                {draft ? (
                    <>
                        <h2>
                            <input
                                value={draft.name}
                                onChange={e => setDraft({ ...draft, name: e.target.value })}
                            />
                        </h2>
                        <p>类型:{KIND_LABEL[draft.kind]}</p>

                        {draft.kind === 'points' && (
                            <>
                                <label style={{ display: 'block', margin: '12px 0' }}>
                                    <input
                                        type="checkbox"
                                        checked={!!draft.isSingle}
                                        onChange={e => setDraft({ ...draft, isSingle: e.target.checked })}
                                    />
                                    是否作为单点数集
                                </label>

                                <div style={{ marginBottom: 8 }}>
                                    <button
                                        onClick={() =>
                                            setDraft({
                                                ...draft,
                                                variables: [
                                                    ...draft.variables,
                                                    {
                                                        id: 'v_' + Math.random().toString(36).slice(2, 8),
                                                        name: '新元素',
                                                        description: '',
                                                        initial: 0,
                                                        min: 0,
                                                        max: 99,
                                                    },
                                                ],
                                            })
                                        }
                                    >
                                        添加元素
                                    </button>
                                </div>

                                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                    <thead>
                                        <tr>
                                            <th>元素名</th>
                                            <th>描述</th>
                                            <th>初始值</th>
                                            <th>下限</th>
                                            <th>上限</th>
                                            <th></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {draft.variables.map((v, i) => (
                                            <tr key={v.id}>
                                                <td>
                                                    <input
                                                        value={v.name}
                                                        onChange={e => updateDraftVar(i, { name: e.target.value })}
                                                    />
                                                </td>
                                                <td>
                                                    <input
                                                        value={v.description ?? ''}
                                                        onChange={e => updateDraftVar(i, { description: e.target.value })}
                                                    />
                                                </td>
                                                <td>
                                                    <input
                                                        type="number"
                                                        value={v.initial ?? ''}
                                                        onChange={e => updateDraftVar(i, { initial: toNum(e.target.value) })}
                                                    />
                                                </td>
                                                <td>
                                                    <input
                                                        type="number"
                                                        value={v.min ?? ''}
                                                        onChange={e => updateDraftVar(i, { min: toNum(e.target.value) })}
                                                    />
                                                </td>
                                                <td>
                                                    <input
                                                        type="number"
                                                        value={v.max ?? ''}
                                                        onChange={e => updateDraftVar(i, { max: toNum(e.target.value) })}
                                                    />
                                                </td>
                                                <td>
                                                    <button
                                                        onClick={() =>
                                                            setDraft({
                                                                ...draft,
                                                                variables: draft.variables.filter((_, j) => j !== i),
                                                            })
                                                        }
                                                    >
                                                        ✕
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </>
                        )}

                        {draft.kind === 'tags' && (
                            <>
                                <div style={{ margin: '12px 0' }}>
                                    <button
                                        onClick={() =>
                                            setDraft({
                                                ...draft,
                                                tags: [
                                                    ...draft.tags,
                                                    {
                                                        id: 't_' + Math.random().toString(36).slice(2, 8),
                                                        name: '新元素',
                                                        description: '',
                                                        excludes: [],
                                                        effects: [],
                                                    },
                                                ],
                                            })
                                        }
                                    >
                                        添加元素
                                    </button>
                                </div>

                                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                    <thead>
                                        <tr>
                                            <th>元素名</th>
                                            <th>描述</th>
                                            <th>对立</th>
                                            <th>效果</th>
                                            <th>消耗</th>
                                            <th></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {draft.tags.map((t, i) => (
                                            <tr key={t.id}>
                                                <td>
                                                    <input
                                                        value={t.name}
                                                        onChange={e => updateDraftTag(i, { name: e.target.value })}
                                                    />
                                                </td>
                                                <td>
                                                    <input
                                                        value={t.description ?? ''}
                                                        onChange={e => updateDraftTag(i, { description: e.target.value })}
                                                    />
                                                </td>
                                                <td>
                                                    {(t.excludes ?? []).map(id => (
                                                        <span key={id} style={{ marginRight: 6, whiteSpace: 'nowrap' }}>
                                                            {labelOf(system, id)}
                                                            <button
                                                                onClick={() =>
                                                                    updateDraftTag(i, {
                                                                        excludes: (t.excludes ?? []).filter(x => x !== id),
                                                                    })
                                                                }
                                                            >
                                                                ✕
                                                            </button>
                                                        </span>
                                                    ))}
                                                    <select
                                                        value={pickSet['ex-' + i] ?? ''}
                                                        onChange={e =>
                                                            setPickSet({ ...pickSet, ['ex-' + i]: e.target.value })
                                                        }
                                                    >
                                                        <option value="">+ 对立 · 选择集</option>
                                                        {system.sets
                                                            .filter(s => s.kind === 'points' || s.kind === 'tags')
                                                            .map(s => (
                                                                <option key={s.id} value={s.id}>
                                                                    {s.name}
                                                                </option>
                                                            ))}
                                                    </select>
                                                    {pickSet['ex-' + i] && (
                                                        <select
                                                            value=""
                                                            onChange={e => {
                                                                if (e.target.value) {
                                                                    addExclude(i, e.target.value);
                                                                    setPickSet({ ...pickSet, ['ex-' + i]: '' });
                                                                }
                                                            }}
                                                        >
                                                            <option value="">选择元素</option>
                                                            {elementsOf(system, pickSet['ex-' + i]).filter(el => el.id !== t.id).map(el => (
                                                                <option key={el.id} value={el.id}>
                                                                    {el.name}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    )}
                                                </td>
                                                <td>
                                                    {(t.effects ?? []).map((ef, j) => (
                                                        <span key={j} style={{ marginRight: 6, whiteSpace: 'nowrap' }}>
                                                            {varLabel(system, ef.variableId)}
                                                            <input
                                                                type="number"
                                                                style={{ width: 56 }}
                                                                value={ef.delta}
                                                                onChange={e => setEffectDelta(i, j, Number(e.target.value) || 0)}
                                                            />
                                                            <button
                                                                onClick={() =>
                                                                    updateDraftTag(i, {
                                                                        effects: (t.effects ?? []).filter((_, k) => k !== j),
                                                                    })
                                                                }
                                                            >
                                                                ✕
                                                            </button>
                                                        </span>
                                                    ))}
                                                    <select
                                                        value={pickSet['ef-' + i] ?? ''}
                                                        onChange={e =>
                                                            setPickSet({ ...pickSet, ['ef-' + i]: e.target.value })
                                                        }
                                                    >
                                                        <option value="">+ 效果 · 选择集</option>
                                                        {system.sets
                                                            .filter(s => s.kind === 'points')
                                                            .map(s => (
                                                                <option key={s.id} value={s.id}>
                                                                    {s.name}
                                                                </option>
                                                            ))}
                                                    </select>
                                                    {pickSet['ef-' + i] && (
                                                        <select
                                                            value=""
                                                            onChange={e => {
                                                                if (e.target.value) {
                                                                    addEffect(i, e.target.value);
                                                                    setPickSet({ ...pickSet, ['ef-' + i]: '' });
                                                                }
                                                            }}
                                                        >
                                                            <option value="">选择元素</option>
                                                            {elementsOf(system, pickSet['ef-' + i]).map(el => (
                                                                <option key={el.id} value={el.id}>
                                                                    {el.name}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    )}
                                                </td>
                                                <td>
                                                    {t.cost && (
                                                        <span style={{ marginRight: 6, whiteSpace: 'nowrap' }}>
                                                            {varLabel(system, t.cost.variable)}
                                                            <input
                                                                type="number"
                                                                style={{ width: 56 }}
                                                                value={t.cost.up}
                                                                onChange={e =>
                                                                    updateDraftTag(i, {
                                                                        cost: {
                                                                            variable: t.cost!.variable,
                                                                            up: Number(e.target.value) || 0,
                                                                        },
                                                                    })
                                                                }
                                                            />
                                                            <button onClick={() => updateDraftTag(i, { cost: undefined })}>
                                                                ✕
                                                            </button>
                                                        </span>
                                                    )}
                                                    <select
                                                        value={pickSet['co-' + i] ?? ''}
                                                        onChange={e =>
                                                            setPickSet({ ...pickSet, ['co-' + i]: e.target.value })
                                                        }
                                                    >
                                                        <option value="">+ 消耗 · 选择集</option>
                                                        {system.sets
                                                            .filter(s => s.kind === 'points')
                                                            .map(s => (
                                                                <option key={s.id} value={s.id}>
                                                                    {s.name}
                                                                </option>
                                                            ))}
                                                    </select>
                                                    {pickSet['co-' + i] && (
                                                        <select
                                                            value=""
                                                            onChange={e => {
                                                                if (e.target.value) {
                                                                    setCost(i, e.target.value);
                                                                    setPickSet({ ...pickSet, ['co-' + i]: '' });
                                                                }
                                                            }}
                                                        >
                                                            <option value="">选择元素</option>
                                                            {elementsOf(system, pickSet['co-' + i]).map(el => (
                                                                <option key={el.id} value={el.id}>
                                                                    {el.name}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    )}
                                                </td>
                                                <td>
                                                    <button
                                                        onClick={() =>
                                                            setDraft({
                                                                ...draft,
                                                                tags: draft.tags.filter((_, k) => k !== i),
                                                            })
                                                        }
                                                    >
                                                        ✕
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </>
                        )}

                        {draft.kind === 'text' && (
                            <>
                                <div style={{ margin: '12px 0' }}>
                                    <button
                                        onClick={() =>
                                            setDraft({
                                                ...draft,
                                                items: [
                                                    ...draft.items,
                                                    {
                                                        id: 'ti_' + Math.random().toString(36).slice(2, 8),
                                                        name: '新元素',
                                                        description: '',
                                                        editable: true,
                                                    },
                                                ],
                                            })
                                        }
                                    >
                                        添加元素
                                    </button>
                                </div>

                                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                    <thead>
                                        <tr>
                                            <th>元素名</th>
                                            <th>描述</th>
                                            <th>玩家可否修改</th>
                                            <th></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {draft.items.map((it, i) => (
                                            <tr key={it.id}>
                                                <td>
                                                    <input
                                                        value={it.name}
                                                        onChange={e => updateDraftItem(i, { name: e.target.value })}
                                                    />
                                                </td>
                                                <td>
                                                    <input
                                                        value={it.description ?? ''}
                                                        onChange={e => updateDraftItem(i, { description: e.target.value })}
                                                    />
                                                </td>
                                                <td>
                                                    <input
                                                        type="checkbox"
                                                        checked={!!it.editable}
                                                        onChange={e => updateDraftItem(i, { editable: e.target.checked })}
                                                    />
                                                </td>
                                                <td>
                                                    <button
                                                        onClick={() =>
                                                            setDraft({
                                                                ...draft,
                                                                items: draft.items.filter((_, k) => k !== i),
                                                            })
                                                        }
                                                    >
                                                        ✕
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </>
                        )}

                        <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
                            <button disabled={!dirty} onClick={cancelDraft}>取消</button>
                            <button disabled={!dirty} onClick={saveDraft}>保存</button>
                        </div>
                    </>
                ):(
                    <p>请选中一个集</p>
                )}
            </section>

            <aside
                style={{ width: 240, borderLeft: '1px solid #999', paddingLeft: 14}}
                onContextMenu={e => {
                    e.preventDefault();
                    setMenu({ x: e.clientX, y: e.clientY, setId: '' });
                }}
            >
                <h3>集设置</h3>

                <button
                    onClick={() => {
                        if (dirty && !window.confirm('有未保存的修改，确定放弃吗？')) return;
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
                            onClick={() => selectSet(s.id)}
                            onContextMenu={e => {
                                e.preventDefault();
                                e.stopPropagation();
                                setMenu({ x: e.clientX, y: e.clientY, setId: s.id });
                            }}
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

            {menu && (
                <div
                    onClick={e => e.stopPropagation()}
                    style={{
                        position: 'fixed', left: menu.x, top: menu.y, zIndex: 1000,
                        background: '#fff', border: '1px solid #ccc', borderRadius: 4,
                        padding: 4, minWidth: 80, boxShadow: '0 2px 8px rgba(0,0,0,.15)',
                    }}
                >
                    <div
                        onClick={() => menu.setId && copySet()}
                        style={{
                            padding: '4px 10px',
                            cursor: menu.setId ? 'pointer' : 'default',
                            color: menu.setId ? '#000' : '#bbb',
                        }}
                    >复制</div>
                    <div onClick={pasteSet} style={{ padding: '4px 10px', cursor: 'pointer' }}>粘贴</div>
                    <div
                        onClick={() => menu.setId && deleteSet()}
                        style={{
                            padding: '4px 10px',
                            cursor: menu.setId ? 'pointer' : 'default',
                            color: menu.setId ? '#000' : '#bbb',
                        }}
                    >删除</div>
                </div>
            )}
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

function toNum(text: string): number | undefined {
    if (text.trim() === '') return undefined;
    return Number(text);
}

function varLabel(system: GameSystem, id: string): string {
    for (const s of system.sets) {
        if (s.kind !== 'points') continue;
        const v = s.variables.find(x => x.id === id);
        if (v) return v.name;
    }
    return id;
}

function tagLabel(system: GameSystem, id: string): string {
    for (const s of system.sets) {
        if (s.kind !== 'tags') continue;
        const t = s.tags.find(x => x.id === id);
        if (t) return t.name;
    }
    return id;
}

function labelOf(system: GameSystem, id: string): string {
    for (const s of system.sets) {
        if (s.kind === 'points') {
            const v = s.variables.find(x => x.id === id);
            if (v) return v.name;
        } else if (s.kind === 'tags') {
            const t = s.tags.find(x => x.id === id);
            if (t) return t.name;
        }
    }
    return id;
}

function elementsOf(system: GameSystem, setId: string): { id: string; name: string }[] {
    const s = system.sets.find(x => x.id === setId);
    if (!s) return [];
    if (s.kind === 'points') return s.variables.map(v => ({ id: v.id, name: v.name }));
    if (s.kind === 'tags') return s.tags.map(t => ({ id: t.id, name: t.name }));
    return [];
}