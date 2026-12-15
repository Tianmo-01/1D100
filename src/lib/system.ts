//模板创造模块

import type { GameSystem } from "../types/system";

//空模板
export function createSystem(name = '未命名规则'):GameSystem
{
    return{
        id:'sys_' + Math.random().toString(36).slice(2,8),
        name,
        version:1,
        sets:[],
    };
}

//复制模板
export function cloneSystem(source:GameSystem,name:string):GameSystem
{
    return{
        ...JSON.parse(JSON.stringify(source)) as GameSystem,
        id:'sys_' + Math.random().toString(36).slice(2,8),
        name,
        version:1,
    };
}