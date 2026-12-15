//规则构建面板

import { useState } from "react";
import type { GameSystem, Setkind } from "../types/system";
import {
    moveSet,
    setMultiple,
    setSetHidden,
    setTagCosts,
    setTagEffects,
    setVariableCost,
} from "../lib/template";

interface Props {
    system: GameSystem;
    onChange: (next: GameSystem) => void;
}

type RuleTab = 'layout' | 'points' | 'tags';

//池：单点数集里的变量
interface Pool {
    id: string;
    name: string;
    setName: string;
}

//可加效果的变量：普通点数集里的变量
interface VarRef {
    id: string;
    name: string;
    setName: string;
}

const KIND_LABEL: Record<Setkind, string> = {
    points: '点数集',
    tags: '标签集',
    text: '文本集',
};

const TAB_LABEL: Record<RuleTab, string> = {
    layout: '角色卡布局',
    points: '点数消耗',
    tags: '标签规则',
};

const TABS: RuleTab[] = ['layout', 'points', 'tags'];

export default function RuleEditor({ system, onChange }: Props) {
    const [tab, setTab] = useState<RuleTab>('layout');

    const pools: Pool[] = system.sets.flatMap(s =>
        s.kind === 'points' && s.isSingle
            ? s.variables.map(v => ({ id: v.id, name: v.name, setName: s.name }))
            : [],
    );

    const vars: VarRef[] = system.sets.flatMap(s =>
        s.kind === 'points' && !s.isSingle
            ? s.variables.map(v => ({ id: v.id, name: v.name, setName: s.name }))
            : [],
    );

    return (
        <div style={{ display: 'flex', gap: 20 }}>
            <aside style={{ width: 160 }}>
                {TABS.map(k => (
                    <div
                        key={k}
                        onClick={() => setTab(k)}
                        style={{
                            padding: '6px 8px',
                            cursor: 'pointer',
                            fontWeight: tab === k ? 'bold' : 'normal',
                            background: tab === k ? '#eee' : undefined,
                        }}
                    >
                        {TAB_LABEL[k]}
                    </div>
                ))}
            </aside>

            <section style={{ flex: 1 }}>
                {tab === 'layout' && <LayoutTable system={system} onChange={onChange} />}
                {tab === 'points' && <PointsTable system={system} onChange={onChange} pools={pools} />}
                {tab === 'tags' && (
                    <TagsRules system={system} onChange={onChange} pools={pools} vars={vars} />
                )}
            </section>
        </div>
    );
}

//角色卡布局
function LayoutTable({
    system,
    onChange,
}: {
    system: GameSystem;
    onChange: (next: GameSystem) => void;
}) {
    return (
        <>
            <h2>角色卡布局</h2>
            <p style={{ color: '#666', fontSize: 13 }}>
                上下箭头调整角色卡上的显示顺序，勾选决定这个集是否出现在玩家界面。
            </p>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                    <tr>
                        <th align="left">集名</th>
                        <th align="left">类型</th>
                        <th align="left">顺序</th>
                        <th align="left">显示在角色卡</th>
                    </tr>
                </thead>
                <tbody>
                    {system.sets.map((s, i) => (
                        <tr key={s.id} style={{ borderTop: '1px solid #eee' }}>
                            <td>{s.name}</td>
                            <td>{KIND_LABEL[s.kind]}</td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                                <button
                                    disabled={i === 0}
                                    onClick={() => onChange(moveSet(system, s.id, -1))}
                                >
                                    ↑
                                </button>
                                <button
                                    disabled={i === system.sets.length - 1}
                                    onClick={() => onChange(moveSet(system, s.id, 1))}
                                >
                                    ↓
                                </button>
                                <span style={{ marginLeft: 8, color: '#666' }}>{i + 1}</span>
                            </td>
                            <td>
                                <input
                                    type="checkbox"
                                    checked={!s.hidden}
                                    onChange={e => onChange(setSetHidden(system, s.id, !e.target.checked))}
                                />
                            </td>
                        </tr>
                    ))}
                    {system.sets.length === 0 && (
                        <tr>
                            <td colSpan={4}>还没有集，先去集设置新建</td>
                        </tr>
                    )}
                </tbody>
            </table>
        </>
    );
}

//点数消耗
function PointsTable({
    system,
    onChange,
    pools,
}: {
    system: GameSystem;
    onChange: (next: GameSystem) => void;
    pools: Pool[];
}) {
    const rows = system.sets.flatMap(s =>
        s.kind === 'points' && !s.isSingle
            ? s.variables.map(v => ({ variable: v, setId: s.id, setName: s.name }))
            : [],
    );

    return (
        <>
            <h2>点数消耗</h2>
            <p style={{ color: '#666', fontSize: 13 }}>
                选一个消耗池：升 1 点扣 up，降 1 点退 down。地板就是集设置里的下限 min（这里只读）。
            </p>

            {pools.length === 0 && (
                <p style={{ color: '#a60' }}>还没有单点数集，先去集设置新建一个当作消耗池</p>
            )}

            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                    <tr>
                        <th align="left">变量</th>
                        <th align="left">所属集</th>
                        <th align="left">最小值</th>
                        <th align="left">消耗池</th>
                        <th align="left">加点消耗</th>
                        <th align="left">降点返还</th>
                        <th align="left"></th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map(({ variable: v, setId, setName }) => {
                        const cost = v.cost;
                        const warn = !!cost && cost.down > cost.up;

                        return (
                            <tr key={v.id} style={{ borderTop: '1px solid #eee' }}>
                                <td>{v.name}</td>
                                <td>{setName}</td>
                                <td>{v.min ?? '—'}</td>
                                <td>
                                    <select
                                        value={cost?.pool ?? ''}
                                        onChange={e => {
                                            const pool = e.target.value;
                                            onChange(
                                                pool
                                                    ? setVariableCost(system, setId, v.id, {
                                                          pool,
                                                          up: cost?.up ?? 1,
                                                          down: cost?.down ?? 1,
                                                      })
                                                    : setVariableCost(system, setId, v.id, undefined),
                                            );
                                        }}
                                    >
                                        <option value="">未设置</option>
                                        {pools.map(p => (
                                            <option key={p.id} value={p.id}>
                                                {p.setName} / {p.name}
                                            </option>
                                        ))}
                                    </select>
                                </td>
                                <td>
                                    <input
                                        type="number"
                                        min={0}
                                        style={{ width: 56 }}
                                        disabled={!cost}
                                        value={cost?.up ?? ''}
                                        onChange={e =>
                                            cost &&
                                            onChange(
                                                setVariableCost(system, setId, v.id, {
                                                    ...cost,
                                                    up: Number(e.target.value) || 0,
                                                }),
                                            )
                                        }
                                    />
                                </td>
                                <td>
                                    <input
                                        type="number"
                                        min={0}
                                        style={{ width: 56 }}
                                        disabled={!cost}
                                        value={cost?.down ?? ''}
                                        onChange={e =>
                                            cost &&
                                            onChange(
                                                setVariableCost(system, setId, v.id, {
                                                    ...cost,
                                                    down: Number(e.target.value) || 0,
                                                }),
                                            )
                                        }
                                    />
                                </td>
                                <td>
                                    {warn && (
                                        <span style={{ color: '#a60', whiteSpace: 'nowrap' }}>
                                            返还大于消耗，玩家可循环刷点
                                        </span>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                    {rows.length === 0 && (
                        <tr>
                            <td colSpan={7}>还没有普通点数集的元素</td>
                        </tr>
                    )}
                </tbody>
            </table>
        </>
    );
}

//标签规则
function TagsRules({
    system,
    onChange,
    pools,
    vars,
}: {
    system: GameSystem;
    onChange: (next: GameSystem) => void;
    pools: Pool[];
    vars: VarRef[];
}) {
    const sets = system.sets.filter(s => s.kind === 'tags');

    return (
        <>
            <h2>标签规则</h2>
            <p style={{ color: '#666', fontSize: 13 }}>
                效果 = 选中后加减属性；点数变化 = 正数扣点、负数返还（比如负面特质给 1 点就填 -1）。
            </p>

            {sets.length === 0 && <p>还没有标签集，先去集设置新建</p>}

            {sets.map(s => {
                if (s.kind !== 'tags') return null;

                return (
                    <div key={s.id} style={{ marginBottom: 24 }}>
                        <h3 style={{ margin: '0 0 4px' }}>{s.name}</h3>

                        <label style={{ display: 'block', marginBottom: 8 }}>
                            <input
                                type="checkbox"
                                checked={!!s.multiple}
                                onChange={e => onChange(setMultiple(system, s.id, e.target.checked))}
                            />
                            可多选
                        </label>

                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr>
                                    <th align="left">标签</th>
                                    <th align="left">效果</th>
                                    <th align="left">点数变化</th>
                                </tr>
                            </thead>
                            <tbody>
                                {s.tags.map(t => {
                                    const effects = t.effects ?? [];
                                    const costs = t.costs ?? [];

                                    return (
                                        <tr key={t.id} style={{ borderTop: '1px solid #eee' }}>
                                            <td style={{ verticalAlign: 'top' }}>{t.name}</td>

                                            <td>
                                                {effects.map((ef, k) => (
                                                    <span
                                                        key={k}
                                                        style={{ marginRight: 8, whiteSpace: 'nowrap' }}
                                                    >
                                                        {varName(system, ef.variableId)}
                                                        <input
                                                            type="number"
                                                            style={{ width: 56 }}
                                                            value={ef.delta}
                                                            onChange={e =>
                                                                onChange(
                                                                    setTagEffects(
                                                                        system,
                                                                        s.id,
                                                                        t.id,
                                                                        effects.map((x, i) =>
                                                                            i === k
                                                                                ? {
                                                                                      ...x,
                                                                                      delta:
                                                                                          Number(
                                                                                              e.target
                                                                                                  .value,
                                                                                          ) || 0,
                                                                                  }
                                                                                : x,
                                                                        ),
                                                                    ),
                                                                )
                                                            }
                                                        />
                                                        <button
                                                            onClick={() =>
                                                                onChange(
                                                                    setTagEffects(
                                                                        system,
                                                                        s.id,
                                                                        t.id,
                                                                        effects.filter(
                                                                            (_, i) => i !== k,
                                                                        ),
                                                                    ),
                                                                )
                                                            }
                                                        >
                                                            ✕
                                                        </button>
                                                    </span>
                                                ))}

                                                <select
                                                    value=""
                                                    onChange={e => {
                                                        if (!e.target.value) return;
                                                        onChange(
                                                            setTagEffects(system, s.id, t.id, [
                                                                ...effects,
                                                                {
                                                                    variableId: e.target.value,
                                                                    delta: 1,
                                                                },
                                                            ]),
                                                        );
                                                    }}
                                                >
                                                    <option value="">+ 效果</option>
                                                    {vars.map(v => (
                                                        <option key={v.id} value={v.id}>
                                                            {v.setName} / {v.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </td>

                                            <td>
                                                {costs.map((c, k) => {
                                                    const pool = pools.find(p => p.id === c.variable);

                                                    return (
                                                        <span
                                                            key={k}
                                                            style={{ marginRight: 8, whiteSpace: 'nowrap' }}
                                                        >
                                                            {pool
                                                                ? `${pool.setName} / ${pool.name}`
                                                                : c.variable}
                                                            <input
                                                                type="number"
                                                                style={{ width: 56 }}
                                                                value={c.delta}
                                                                onChange={e =>
                                                                    onChange(
                                                                        setTagCosts(
                                                                            system,
                                                                            s.id,
                                                                            t.id,
                                                                            costs.map((x, i) =>
                                                                                i === k
                                                                                    ? {
                                                                                          ...x,
                                                                                          delta:
                                                                                              Number(
                                                                                                  e.target
                                                                                                      .value,
                                                                                              ) || 0,
                                                                                      }
                                                                                    : x,
                                                                            ),
                                                                        ),
                                                                    )
                                                                }
                                                            />
                                                            <button
                                                                onClick={() =>
                                                                    onChange(
                                                                        setTagCosts(
                                                                            system,
                                                                            s.id,
                                                                            t.id,
                                                                            costs.filter(
                                                                                (_, i) => i !== k,
                                                                            ),
                                                                        ),
                                                                    )
                                                                }
                                                            >
                                                                ✕
                                                            </button>
                                                        </span>
                                                    );
                                                })}

                                                <select
                                                    value=""
                                                    onChange={e => {
                                                        if (!e.target.value) return;
                                                        onChange(
                                                            setTagCosts(system, s.id, t.id, [
                                                                ...costs,
                                                                {
                                                                    variable: e.target.value,
                                                                    delta: 1,
                                                                },
                                                            ]),
                                                        );
                                                    }}
                                                >
                                                    <option value="">+ 点数变化</option>
                                                    {pools.map(p => (
                                                        <option key={p.id} value={p.id}>
                                                            {p.setName} / {p.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {s.tags.length === 0 && (
                                    <tr>
                                        <td colSpan={3}>这个标签集还没有标签</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                );
            })}
        </>
    );
}

function varName(system: GameSystem, id: string): string {
    for (const s of system.sets) {
        if (s.kind !== 'points') continue;
        const v = s.variables.find(x => x.id === id);
        if (v) return v.name;
    }
    return id;
}
