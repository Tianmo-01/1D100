//GM自定义面板喵

//集类型
export type Setkind = 'tags' | 'points' | 'text';


export interface Variable
{
    id:string;
    name:string;
    description?:string;
    initial?:number;
    min?:number;
    max?:number;
    //点数消耗：pool 为单点数集中的变量 id
    cost?: { pool: string; up: number; down: number };
}


export interface Tag
{
    id:string;
    name:string;
    description?:string;
    excludes?:string[];
    effects?:{ variableId: string; delta: number}[];
    //点数变化：正=扣点，负=得点，可关联多个池
    costs?: { variable: string; delta: number }[];
}


export interface TextItem
{
    id: string;
    name: string;
    description?: string;
    editable?: boolean;
}

interface BaseSet 
{ 
    id: string;
    name: string;
    kind: Setkind;
    //是否显示在玩家角色卡上
    hidden?: boolean;
}

export interface PointsSet extends BaseSet
{
    kind: 'points';
    isSingle?: boolean;
    variables: Variable[];
}

export interface TagsSet extends BaseSet
{
    kind: 'tags';
    multiple?: boolean;
    tags: Tag[];
}

export interface TextSet extends BaseSet
{
    kind: 'text';
    items: TextItem[];
}

export type GameSet = PointsSet | TagsSet | TextSet;

export interface GameSystem
{
    id: string;
    name: string;
    version: number;
    sets: GameSet[];
}


