//玩家角色卡数据

export interface Character
{
    id:string;
    templateId: string;
    name: string;
    //变量 id -> 玩家加减的点数（相对初始值，不含标签效果）
    values: Record<string, number>;
    //标签集 id -> 已选标签 id
    tags: Record<string, string[]>;
    //文本元素 id -> 玩家填写内容
    texts: Record<string, string>;
}
