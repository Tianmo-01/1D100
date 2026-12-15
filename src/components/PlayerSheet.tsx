//玩家车卡界面

import { useEffect, useRef, useState } from "react";
import type { Character } from "../types/character";
import type { GameSystem, PointsSet, TagsSet, TextSet } from "../types/system";
import {
    canLower,
    canLowerBy,
    canPickTag,
    canRaise,
    canRaiseBy,
    createCharacter,
    exportCharacter,
    findVariable,
    loadCharacterStore,
    lowerVariable,
    lowerVariableBy,
    parseCharacter,
    poolLeft,
    raiseVariable,
    raiseVariableBy,
    saveCharacterStore,
    setText,
    toggleTag,
    valueOf,
    type CharacterStore,
} from "../lib/character";

const CARD: React.CSSProperties = {
    border: '1px solid #ddd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
};

const CAPTION: React.CSSProperties = { color: '#888', fontSize: 12 };

const STEP_BTN: React.CSSProperties = { padding: '2px 6px' };

export default function PlayerSheet({ system }: { system: GameSystem }) {
    const [store, setStore] = useState<CharacterStore>(() => loadCharacterStore(system));
    const fileRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        saveCharacterStore(store);
    }, [store]);

    const character = store.characters.find(c => c.id === store.activeId) ?? store.characters[0];

    function updateCharacter(next: Character) {
        setStore({
            ...store,
            characters: store.characters.map(c => (c.id === next.id ? next : c)),
        });
    }

    function addCharacter() {
        const created = createCharacter(system.id, `角色 ${store.characters.length + 1}`);
        setStore({ ...store, characters: [...store.characters, created], activeId: created.id });
    }

    function removeCharacter() {
        if (!window.confirm(`确定删除「${character.name}」吗？`)) return;
        const rest = store.characters.filter(c => c.id !== character.id);
        if (rest.length === 0) {
            const created = createCharacter(system.id);
            setStore({ ...store, characters: [created], activeId: created.id });
            return;
        }
        setStore({ ...store, characters: rest, activeId: rest[0].id });
    }

    function exportCard() {
        const blob = new Blob([exportCharacter(character)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${character.name || '角色卡'}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }

    function importCard(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        file.text().then(text => {
            const imported = parseCharacter(text, system.id);
            if (!imported) {
                window.alert('这个文件不是有效的角色卡');
                return;
            }
            setStore(s => ({ ...s, characters: [...s.characters, imported], activeId: imported.id }));
        });
    }

    const visible = system.sets.filter(s => !s.hidden);

    return (
        <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <select
                    value={character.id}
                    onChange={e => setStore({ ...store, activeId: e.target.value })}
                >
                    {store.characters.map(c => (
                        <option key={c.id} value={c.id}>
                            {c.name}
                        </option>
                    ))}
                </select>
                <input
                    value={character.name}
                    placeholder="角色名"
                    onChange={e => updateCharacter({ ...character, name: e.target.value })}
                />
                <button onClick={addCharacter}>新建角色</button>
                <button onClick={removeCharacter}>删除角色</button>
                <button onClick={exportCard}>导出</button>
                <button onClick={() => fileRef.current?.click()}>导入</button>
                <input
                    ref={fileRef}
                    type="file"
                    accept=".json,application/json"
                    style={{ display: 'none' }}
                    onChange={importCard}
                />
            </div>

            {visible.length === 0 && <p>这个模板还没有可显示的集，让 GM 先去规则构建里安排一下</p>}

            {visible.map(s => {
                if (s.kind === 'points') {
                    return (
                        <PointsCard
                            key={s.id}
                            system={system}
                            character={character}
                            set={s}
                            onChange={updateCharacter}
                        />
                    );
                }
                if (s.kind === 'tags') {
                    return (
                        <TagsCard
                            key={s.id}
                            system={system}
                            character={character}
                            set={s}
                            onChange={updateCharacter}
                        />
                    );
                }
                return (
                    <TextCard
                        key={s.id}
                        character={character}
                        set={s}
                        onChange={updateCharacter}
                    />
                );
            })}
        </div>
    );
}

//点数集：普通集显示加减，单点数集显示剩余
function PointsCard({
    system,
    character,
    set,
    onChange,
}: {
    system: GameSystem;
    character: Character;
    set: PointsSet;
    onChange: (next: Character) => void;
}) {
    return (
        <section style={CARD}>
            <h3 style={{ margin: '0 0 8px' }}>
                {set.name}
                {set.isSingle && <span style={CAPTION}> · 点数池</span>}
            </h3>

            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <tbody>
                    {set.variables.map(v => {
                        const value = set.isSingle
                            ? poolLeft(system, character, v.id)
                            : valueOf(system, character, v.id);
                        const pool = v.cost ? findVariable(system, v.cost.pool) : null;

                        return (
                            <tr key={v.id} style={{ borderTop: '1px solid #f0f0f0' }}>
                                <td style={{ padding: '6px 0' }}>
                                    {v.name}
                                    {v.description && <span style={CAPTION}> {v.description}</span>}
                                    {v.cost && (
                                        <div style={CAPTION}>
                                            加点消耗 {v.cost.up}
                                            {pool ? ` / 降点返还 ${v.cost.down}(${pool.variable.name})` : ''}
                                        </div>
                                    )}
                                </td>

                                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                    {set.isSingle ? (
                                        <>
                                            <b>{value}</b>
                                            <span style={CAPTION}> 剩余</span>
                                        </>
                                    ) : (
                                        <>
                                            <button
                                                style={STEP_BTN}
                                                disabled={!canLowerBy(system, character, v.id, 10)}
                                                onClick={() => onChange(lowerVariableBy(system, character, v.id, 10))}
                                            >
                                                -10
                                            </button>
                                            <button
                                                style={STEP_BTN}
                                                disabled={!canLowerBy(system, character, v.id, 5)}
                                                onClick={() => onChange(lowerVariableBy(system, character, v.id, 5))}
                                            >
                                                -5
                                            </button>
                                            <button
                                                disabled={!canLower(system, character, v.id)}
                                                onClick={() => onChange(lowerVariable(system, character, v.id))}
                                            >
                                                -
                                            </button>
                                            <b style={{ display: 'inline-block', minWidth: 36, textAlign: 'center' }}>
                                                {value}
                                            </b>
                                            <button
                                                disabled={!canRaise(system, character, v.id)}
                                                onClick={() => onChange(raiseVariable(system, character, v.id))}
                                            >
                                                +
                                            </button>
                                            <button
                                                style={STEP_BTN}
                                                disabled={!canRaiseBy(system, character, v.id, 5)}
                                                onClick={() => onChange(raiseVariableBy(system, character, v.id, 5))}
                                            >
                                                +5
                                            </button>
                                            <button
                                                style={STEP_BTN}
                                                disabled={!canRaiseBy(system, character, v.id, 10)}
                                                onClick={() => onChange(raiseVariableBy(system, character, v.id, 10))}
                                            >
                                                +10
                                            </button>
                                        </>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                    {set.variables.length === 0 && (
                        <tr>
                            <td style={CAPTION}>这个集还没有元素</td>
                        </tr>
                    )}
                </tbody>
            </table>
        </section>
    );
}

//标签集：单选或多选，点数不够的置灰
function TagsCard({
    system,
    character,
    set,
    onChange,
}: {
    system: GameSystem;
    character: Character;
    set: TagsSet;
    onChange: (next: Character) => void;
}) {
    const selected = character.tags[set.id] ?? [];

    return (
        <section style={CARD}>
            <h3 style={{ margin: '0 0 8px' }}>
                {set.name}
                <span style={CAPTION}> · {set.multiple ? '可多选' : '单选'}</span>
            </h3>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {set.tags.map(t => {
                    const isOn = selected.includes(t.id);
                    const enabled = isOn || canPickTag(system, character, t);

                    return (
                        <button
                            key={t.id}
                            disabled={!enabled}
                            title={tagTip(system, t)}
                            onClick={() => onChange(toggleTag(system, character, set.id, t.id))}
                            style={{
                                padding: '6px 12px',
                                borderRadius: 6,
                                border: '1px solid ' + (isOn ? '#333' : '#ccc'),
                                background: isOn ? '#333' : '#fff',
                                color: isOn ? '#fff' : '#222',
                                opacity: enabled ? 1 : 0.35,
                                cursor: enabled ? 'pointer' : 'not-allowed',
                            }}
                        >
                            {t.name}
                        </button>
                    );
                })}
                {set.tags.length === 0 && <span style={CAPTION}>这个集还没有标签</span>}
            </div>

            {selected.length > 0 && (
                <div style={{ marginTop: 8 }}>
                    {set.tags
                        .filter(t => selected.includes(t.id) && t.description)
                        .map(t => (
                            <div key={t.id} style={CAPTION}>
                                {t.name}:{t.description}
                            </div>
                        ))}
                </div>
            )}
        </section>
    );
}

//文本集：玩家可修改的给输入框，否则只读
function TextCard({
    character,
    set,
    onChange,
}: {
    character: Character;
    set: TextSet;
    onChange: (next: Character) => void;
}) {
    return (
        <section style={CARD}>
            <h3 style={{ margin: '0 0 8px' }}>{set.name}</h3>

            {set.items.map(it => {
                const value = character.texts[it.id] ?? it.description ?? '';
                return (
                    <div key={it.id} style={{ marginBottom: 8 }}>
                        <div style={{ marginBottom: 4 }}>{it.name}</div>
                        {it.editable === false ? (
                            <div style={{ whiteSpace: 'pre-wrap' }}>{value || '—'}</div>
                        ) : (
                            <textarea
                                style={{ width: '100%', minHeight: 60, boxSizing: 'border-box' }}
                                value={value}
                                placeholder={it.description}
                                onChange={e => onChange(setText(character, it.id, e.target.value))}
                            />
                        )}
                    </div>
                );
            })}
            {set.items.length === 0 && <span style={CAPTION}>这个集还没有元素</span>}
        </section>
    );
}

//标签的悬停说明
function tagTip(system: GameSystem, tag: { effects?: { variableId: string; delta: number }[]; costs?: { variable: string; delta: number }[] }): string {
    const parts: string[] = [];
    for (const ef of tag.effects ?? []) {
        parts.push(`${findVariable(system, ef.variableId)?.variable.name ?? ef.variableId} ${ef.delta > 0 ? '+' : ''}${ef.delta}`);
    }
    for (const c of tag.costs ?? []) {
        parts.push(`${findVariable(system, c.variable)?.variable.name ?? c.variable} ${c.delta > 0 ? '扣除' : '得到'}${Math.abs(c.delta)}`);
    }
    return parts.join(',');
}
