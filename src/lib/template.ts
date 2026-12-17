//模板操作层

import type { GameSet, GameSystem, Setkind } from "../types/system";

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

//把一个集的所有变量统一绑定到某个池；pool 为空表示清除
export function applyPoolToSet(
    system: GameSystem,
    setId: string,
    pool: string | undefined,
    up: number,
    down: number,
): GameSystem {
    return mapSet(system, setId, s =>
        s.kind === 'points'
            ? { ...s, variables: s.variables.map(v => ({ ...v, cost: pool ? { pool, up, down } : undefined })) }
            : s,
    );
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
