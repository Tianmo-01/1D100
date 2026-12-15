//模板操作层

import type { GameSet, GameSystem, Setkind, Tag, TextItem, Variable } from "../types/system";

function newId(prefix: string): string {
    return prefix + '_' + Math.random().toString(36).slice(2, 8);
}

function mapSet(system: GameSystem, setId: string, fn: (s: GameSet) => GameSet): GameSystem {
    return { ...system, sets: system.sets.map(s =>(s.id === setId ? fn(s) : s))};
}

//集
export function addSet(system: GameSystem, kind: Setkind, name: string, isSingle = false): GameSystem {
    const base = { id: newId('set'), name };
    const set: GameSet =
        kind === 'points' ? {...base, kind: 'points', isSingle, variables: []}: 
        kind === 'tags' ? {...base, kind: 'tags', tags:[]}:
                        {...base, kind: 'text', items: []};
                return{...system, sets: [...system.sets, set]};
}

export function removeSet(system: GameSystem, setId: string): GameSystem {
    return {...system, sets: system.sets.filter(s => s.id !== setId)};
}

export function renameSet(system: GameSystem, setId: string,name: string): GameSystem {
    return mapSet(system, setId, s => ({...s, name}));
}

export function setSingle(system: GameSystem, setId: string, isSingle: boolean): GameSystem {
    return mapSet(system, setId, s => (s.kind === 'points' ? {...s, isSingle }: s));
}

//标签集是否可多选
export function setMultiple(system: GameSystem, setId: string, multiple: boolean): GameSystem {
    return mapSet(system, setId, s => (s.kind === 'tags' ? { ...s, multiple } : s));
}

//是否显示在玩家角色卡
export function setSetHidden(system: GameSystem, setId: string, hidden: boolean): GameSystem {
    return mapSet(system, setId, s => ({ ...s, hidden }));
}

//集顺序：dir 为 -1 上移，1 下移
export function moveSet(system: GameSystem, setId: string, dir: -1 | 1): GameSystem {
    const index = system.sets.findIndex(s => s.id === setId);
    const target = index + dir;
    if (index < 0 || target < 0 || target >= system.sets.length) return system;
    const sets = [...system.sets];
    [sets[index], sets[target]] = [sets[target], sets[index]];
    return { ...system, sets };
}

//点数集

export function addVariable(system: GameSystem, setId: string, name = '新元素'): GameSystem {
    return mapSet(system, setId, s =>
        s.kind === 'points'
            ? { ...s, variables: [...s.variables, { id: newId('v'), name, description: '', initial: 0, min: 0, max: 99 }] }
            : s,
    );
}

export function updateVariable(system: GameSystem, setId: string, variableId: string, patch: Partial<Variable>): GameSystem {
    return mapSet(system, setId, s =>
        s.kind === 'points'
            ? { ...s, variables: s.variables.map(v => (v.id === variableId ? { ...v, ...patch } : v)) }
            : s,
    );
}

export function removeVariable(system: GameSystem, setId: string, variableId: string): GameSystem {
    return mapSet(system, setId, s =>
        s.kind === 'points' ? { ...s, variables: s.variables.filter(v => v.id !== variableId) } : s,
    );
}

//点数消耗规则：pool 为单点数集中的变量 id
export function setVariableCost(
    system: GameSystem,
    setId: string,
    variableId: string,
    cost: { pool: string; up: number; down: number } | undefined,
): GameSystem {
    return mapSet(system, setId, s =>
        s.kind === 'points'
            ? { ...s, variables: s.variables.map(v => (v.id === variableId ? { ...v, cost } : v)) }
            : s,
    );
}

//标签集
export function addTag(system: GameSystem, setId: string, name = '新元素'): GameSystem {
    return mapSet(system, setId, s =>
        s.kind === 'tags' ? {...s, tags: [...s.tags, { id: newId('t'), name, description: '', excludes: [], effects: []}]}
        : s,
    );
}

export function updateTag(system: GameSystem, setId: string, tagId: string, patch: Partial<Tag>): GameSystem {
    return mapSet(system, setId, s =>
        s.kind === 'tags' ? {...s, tags: s.tags.map(t => (t.id === tagId ? { ...t, ...patch } : t))}: s,
    );
}

export function removeTag(system: GameSystem, setId: string, tagId:string): GameSystem {
    return mapSet(system, setId, s => (s.kind === 'tags' ? { ...s, tags: s.tags.filter(t => t.id !== tagId)} : s))
}

//标签效果
export function setTagEffects(
    system: GameSystem,
    setId: string,
    tagId: string,
    effects: { variableId: string; delta: number }[],
): GameSystem {
    return mapSet(system, setId, s =>
        s.kind === 'tags' ? { ...s, tags: s.tags.map(t => (t.id === tagId ? { ...t, effects } : t)) } : s,
    );
}

//标签点数变化：delta 正=扣点，负=得点
export function setTagCosts(
    system: GameSystem,
    setId: string,
    tagId: string,
    costs: { variable: string; delta: number }[],
): GameSystem {
    return mapSet(system, setId, s =>
        s.kind === 'tags' ? { ...s, tags: s.tags.map(t => (t.id === tagId ? { ...t, costs } : t)) } : s,
    );
}

export function addTextItem(system: GameSystem, setId: string, name = '新元素'): GameSystem {
    return mapSet(system, setId, s =>
        s.kind === 'text' ? { ...s, items: [...s.items, {id: newId('ti'), name, description:'', editable: true}]}: s,
    );
}

export function updateTextItem(system: GameSystem, setId: string, itemId: string,patch:
Partial<TextItem>): GameSystem {
    return mapSet(system, setId, s =>
        s.kind === 'text' ? {...s, items: s.items.map(i => (i.id === itemId ? {...i, ...patch}: i))}
        :s,
    );
}

export function removeTextItem(system: GameSystem, setId: string, itemId: string): GameSystem {
    return mapSet(system, setId, s => (s.kind === 'text' ? {...s, items: s.items.filter(i => i.id !== itemId)} : s));
}