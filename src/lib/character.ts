//角色卡计算与存储

import type { GameSystem, PointsSet, Tag, Variable } from "../types/system";
import type { Character } from "../types/character";

const KEY_PREFIX = 'd1d100.characters.';
const LEGACY_KEY_PREFIX = 'd1d100.character.';

export interface CharacterStore
{
    templateId:string;
    characters:Character[];
    activeId:string;
}

export function newCharacterId(): string {
    return 'ch_' + Math.random().toString(36).slice(2, 8);
}

export function createCharacter(templateId: string, name = '未命名角色'): Character {
    return { id: newCharacterId(), templateId, name, values: {}, tags: {}, texts: {} };
}

//读这个模板下的所有角色卡，没有就新建一张
export function loadCharacterStore(system: GameSystem): CharacterStore {
    try {
        const raw = localStorage.getItem(KEY_PREFIX + system.id);
        if (raw) {
            const saved = JSON.parse(raw) as CharacterStore;
            const characters = (saved.characters ?? []).map(c => ({
                ...createCharacter(system.id),
                ...c,
                id: c.id ?? newCharacterId(),
                templateId: system.id,
            }));
            if (characters.length > 0) {
                const activeId = characters.some(c => c.id === saved.activeId)
                    ? saved.activeId
                    : characters[0].id;
                return { templateId: system.id, characters, activeId };
            }
        }

        //兼容旧版单卡存档
        const legacy = localStorage.getItem(LEGACY_KEY_PREFIX + system.id);
        const first = legacy
            ? { ...createCharacter(system.id), ...(JSON.parse(legacy) as Character), id: newCharacterId(), templateId: system.id }
            : createCharacter(system.id);
        return { templateId: system.id, characters: [first], activeId: first.id };
    } catch {
        const first = createCharacter(system.id);
        return { templateId: system.id, characters: [first], activeId: first.id };
    }
}

export function saveCharacterStore(store: CharacterStore): void {
    try {
        localStorage.setItem(KEY_PREFIX + store.templateId, JSON.stringify(store));
    } catch {
        // ignore
    }
}

//导出成 JSON 文本
export function exportCharacter(character: Character): string {
    return JSON.stringify(character, null, 2);
}

//从 JSON 文本导入，结构不对返回 null
export function parseCharacter(text: string, templateId: string): Character | null {
    try {
        const raw = JSON.parse(text) as Partial<Character>;
        if (!raw || typeof raw !== 'object') return null;
        if (!raw.values && !raw.tags && !raw.texts) return null;
        return {
            id: newCharacterId(),
            templateId,
            name: typeof raw.name === 'string' ? raw.name : '导入的角色',
            values: raw.values ?? {},
            tags: raw.tags ?? {},
            texts: raw.texts ?? {},
        };
    } catch {
        return null;
    }
}

export function findVariable(
    system: GameSystem,
    variableId: string,
): { variable: Variable; set: PointsSet } | null {
    for (const s of system.sets) {
        if (s.kind !== 'points') continue;
        const v = s.variables.find(x => x.id === variableId);
        if (v) return { variable: v, set: s };
    }
    return null;
}

function findTag(system: GameSystem, tagId: string): Tag | null {
    for (const s of system.sets) {
        if (s.kind !== 'tags') continue;
        const t = s.tags.find(x => x.id === tagId);
        if (t) return t;
    }
    return null;
}

//所有池：单点数集里的变量
export function poolsOf(system: GameSystem): { id: string; name: string; setName: string }[] {
    return system.sets.flatMap(s =>
        s.kind === 'points' && s.isSingle
            ? s.variables.map(v => ({ id: v.id, name: v.name, setName: s.name }))
            : [],
    );
}

export function effectOf(system: GameSystem, character: Character, variableId: string): number {
    let sum = 0;
    for (const s of system.sets) {
        if (s.kind !== 'tags') continue;
        const selected = character.tags[s.id] ?? [];
        for (const t of s.tags) {
            if (!selected.includes(t.id)) continue;
            for (const ef of t.effects ?? []) {
                if (ef.variableId === variableId) sum += ef.delta;
            }
        }
    }
    return sum;
}

//变量最终值 = 初始值 + 标签效果 + 玩家加点，截断到 [min, max]
export function valueOf(system: GameSystem, character: Character, variableId: string): number {
    const found = findVariable(system, variableId);
    if (!found) return 0;
    const v = found.variable;
    const raw =
        (v.initial ?? 0) + effectOf(system, character, variableId) + (character.values[variableId] ?? 0);
    return clamp(raw, v.min ?? -Infinity, v.max ?? Infinity);
}

function clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
}

//池剩余 = 池初始值 − 变量加点消耗 − 标签点数变化
export function poolLeft(system: GameSystem, character: Character, poolId: string): number {
    const pool = findVariable(system, poolId);
    if (!pool) return 0;

    let left = pool.variable.initial ?? 0;

    //变量加点/降点
    for (const s of system.sets) {
        if (s.kind !== 'points' || s.isSingle) continue;
        for (const v of s.variables) {
            const cost = v.cost;
            if (!cost || cost.pool !== poolId) continue;
            const delta = character.values[v.id] ?? 0;
            left -= delta >= 0 ? delta * cost.up : delta * cost.down;
        }
    }

    //标签点数变化：正数扣点，负数返还
    for (const s of system.sets) {
        if (s.kind !== 'tags') continue;
        const selected = character.tags[s.id] ?? [];
        for (const t of s.tags) {
            if (!selected.includes(t.id)) continue;
            for (const c of t.costs ?? []) {
                if (c.variable === poolId) left -= c.delta;
            }
        }
    }

    return left;
}

export function canRaise(system: GameSystem, character: Character, variableId: string): boolean {
    const found = findVariable(system, variableId);
    if (!found) return false;
    const v = found.variable;
    if (valueOf(system, character, variableId) + 1 > (v.max ?? Infinity)) return false;
    if (v.cost) return poolLeft(system, character, v.cost.pool) >= v.cost.up;
    return true;
}

export function canLower(system: GameSystem, character: Character, variableId: string): boolean {
    const found = findVariable(system, variableId);
    if (!found) return false;
    return valueOf(system, character, variableId) - 1 >= (found.variable.min ?? -Infinity);
}

export function raiseVariable(system: GameSystem, character: Character, variableId: string): Character {
    if (!canRaise(system, character, variableId)) return character;
    return {
        ...character,
        values: { ...character.values, [variableId]: (character.values[variableId] ?? 0) + 1 },
    };
}

export function lowerVariable(system: GameSystem, character: Character, variableId: string): Character {
    if (!canLower(system, character, variableId)) return character;
    return {
        ...character,
        values: { ...character.values, [variableId]: (character.values[variableId] ?? 0) - 1 },
    };
}

//整步加/减：点多点少都不生效，避免出现半截结果
export function canRaiseBy(system: GameSystem, character: Character, variableId: string, step: number): boolean {
    const found = findVariable(system, variableId);
    if (!found) return false;
    const v = found.variable;
    if (valueOf(system, character, variableId) + step > (v.max ?? Infinity)) return false;
    if (v.cost) return poolLeft(system, character, v.cost.pool) >= v.cost.up * step;
    return true;
}

export function canLowerBy(system: GameSystem, character: Character, variableId: string, step: number): boolean {
    const found = findVariable(system, variableId);
    if (!found) return false;
    return valueOf(system, character, variableId) - step >= (found.variable.min ?? -Infinity);
}

export function raiseVariableBy(system: GameSystem, character: Character, variableId: string, step: number): Character {
    if (!canRaiseBy(system, character, variableId, step)) return character;
    return {
        ...character,
        values: { ...character.values, [variableId]: (character.values[variableId] ?? 0) + step },
    };
}

export function lowerVariableBy(system: GameSystem, character: Character, variableId: string, step: number): Character {
    if (!canLowerBy(system, character, variableId, step)) return character;
    return {
        ...character,
        values: { ...character.values, [variableId]: (character.values[variableId] ?? 0) - step },
    };
}

//选这个标签要扣的点数够不够
export function canPickTag(system: GameSystem, character: Character, tag: Tag): boolean {
    for (const c of tag.costs ?? []) {
        if (c.delta <= 0) continue;
        if (poolLeft(system, character, c.variable) < c.delta) return false;
    }
    return true;
}

function conflictOf(system: GameSystem, aId: string, bId: string): boolean {
    if (aId === bId) return true;
    const a = findTag(system, aId);
    const b = findTag(system, bId);
    if (!a || !b) return false;
    return (a.excludes ?? []).includes(bId) || (b.excludes ?? []).includes(aId);
}

//点一下标签：已选则取消；未选则检查点数、清掉对立项后加入
export function toggleTag(
    system: GameSystem,
    character: Character,
    setId: string,
    tagId: string,
): Character {
    const set = system.sets.find(s => s.id === setId);
    if (!set || set.kind !== 'tags') return character;

    const selected = character.tags[setId] ?? [];

    if (selected.includes(tagId)) {
        return {
            ...character,
            tags: { ...character.tags, [setId]: selected.filter(id => id !== tagId) },
        };
    }

    const tag = set.tags.find(t => t.id === tagId);
    if (!tag || !canPickTag(system, character, tag)) return character;

    //先把所有集里与它对立的标签清掉
    const next: Record<string, string[]> = { ...character.tags };
    for (const s of system.sets) {
        if (s.kind !== 'tags') continue;
        next[s.id] = (next[s.id] ?? []).filter(id => !conflictOf(system, id, tagId));
    }

    const base = set.multiple ? next[setId] ?? [] : [];
    next[setId] = [...base, tagId];

    return { ...character, tags: next };
}

export function setText(character: Character, itemId: string, text: string): Character {
    return { ...character, texts: { ...character.texts, [itemId]: text } };
}
