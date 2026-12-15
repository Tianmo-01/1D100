//内置模板：克苏鲁的呼唤 7版
//说明：本模板不配消耗池，属性/技能由玩家按骰出的数值自由加减（保留 min/max 截断）

import type { GameSystem } from "../types/system";

//属性
const ATTRIBUTES = [
    ['str', '力量'],
    ['con', '体质'],
    ['siz', '体型'],
    ['dex', '敏捷'],
    ['app', '外貌'],
    ['int', '智力'],
    ['pow', '意志'],
    ['edu', '教育'],
    ['luck', '幸运'],
] as const;

//技能：初始值取规则书的基础值
const SKILLS: [string, string, number][] = [
    ['sk-accounting', '会计', 5],
    ['sk-anthropology', '人类学', 1],
    ['sk-appraise', '估价', 5],
    ['sk-archaeology', '考古学', 1],
    ['sk-climb', '攀爬', 20],
    ['sk-credit', '信用评级', 0],
    ['sk-drive', '汽车驾驶', 20],
    ['sk-disguise', '乔装', 5],
    ['sk-dodge', '闪避', 25],
    ['sk-fighting', '格斗（斗殴）', 25],
    ['sk-firearms', '射击（手枪）', 20],
    ['sk-firstaid', '急救', 30],
    ['sk-history', '历史', 5],
    ['sk-intimidate', '恐吓', 15],
    ['sk-jump', '跳跃', 20],
    ['sk-language', '母语', 50],
    ['sk-law', '法律', 5],
    ['sk-library', '图书馆使用', 20],
    ['sk-listen', '聆听', 20],
    ['sk-locksmith', '锁匠', 1],
    ['sk-fasttalk', '话术', 5],
    ['sk-medicine', '医学', 1],
    ['sk-natural', '博物学', 10],
    ['sk-navigate', '导航', 10],
    ['sk-occult', '神秘学', 5],
    ['sk-persuade', '说服', 10],
    ['sk-psychoanalysis', '精神分析', 1],
    ['sk-psychology', '心理学', 10],
    ['sk-ride', '骑术', 5],
    ['sk-science', '科学', 1],
    ['sk-sleight', '妙手', 10],
    ['sk-spot', '侦查', 25],
    ['sk-stealth', '潜行', 20],
    ['sk-survival', '生存', 10],
    ['sk-swim', '游泳', 20],
    ['sk-throw', '投掷', 20],
    ['sk-track', '追踪', 10],
];

//状态
const STATUS: [string, string, number][] = [
    ['hp', '生命值', 10],
    ['mp', '魔法值', 10],
    ['san', '理智值', 50],
    ['mov', '移动力', 8],
];

//职业（单选）
const JOBS: [string, string][] = [
    ['job-detective', '侦探'],
    ['job-reporter', '记者'],
    ['job-doctor', '医生'],
    ['job-professor', '教授'],
    ['job-explorer', '探险家'],
    ['job-soldier', '军人'],
    ['job-thief', '窃贼'],
    ['job-artist', '艺术家'],
];

//背景（玩家填写）
const BACKGROUND: [string, string][] = [
    ['bg-name', '姓名'],
    ['bg-age', '年龄'],
    ['bg-sex', '性别'],
    ['bg-job', '职业'],
    ['bg-home', '居住地'],
    ['bg-image', '人物形象'],
    ['bg-belief', '思想与信念'],
    ['bg-person', '重要之人'],
    ['bg-place', '意义非凡之地'],
    ['bg-treasure', '宝贵之物'],
    ['bg-trait', '特质'],
    ['bg-scar', '伤口与疤痕'],
    ['bg-phobia', '恐惧症与躁狂症'],
];

export const COC7: GameSystem =
{
    id:'coc7',
    name:'克苏鲁的呼唤 7版',
    version:1,
    sets:[
        {
            id:'set-attr',
            name:'属性',
            kind:'points',
            variables:ATTRIBUTES.map(([id,name]) => ({
                id,
                name,
                initial:50,
                min:1,
                max:99,
            })),
        },
        {
            id:'set-status',
            name:'状态',
            kind:'points',
            variables:STATUS.map(([id,name,initial]) => ({
                id,
                name,
                initial,
                min:0,
                max:99,
            })),
        },
        {
            id:'set-skill',
            name:'技能',
            kind:'points',
            variables:SKILLS.map(([id,name,initial]) => ({
                id,
                name,
                initial,
                min:0,
                max:99,
            })),
        },
        {
            id:'set-job',
            name:'职业',
            kind:'tags',
            multiple:false,
            tags:JOBS.map(([id,name]) => ({ id, name })),
        },
        {
            id:'set-background',
            name:'背景',
            kind:'text',
            items:BACKGROUND.map(([id,name]) => ({
                id,
                name,
                editable:true,
            })),
        },
        {
            id:'set-items',
            name:'武器与物品',
            kind:'text',
            items:[
                { id:'item-weapon', name:'武器', description:'例：.38左轮手枪 1d10', editable:true },
                { id:'item-gear', name:'装备与物品', description:'随身携带的东西', editable:true },
            ],
        },
    ],
};
