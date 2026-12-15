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
}


export interface Tag
{
    id:string;
    name:string;
    description?:string;
    excludes?:string[];
    effects?:{ variableId: string; delta: number}[];
    cost?: { variable: string; up: number };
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


