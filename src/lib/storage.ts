import type { GameSystem } from "../types/system";

const TEMPLATES_KEY = 'd1d100.templates.v1';

export interface TemplateStore
{
    templates:GameSystem[];//当前正在使用的模板
    activeId:string;
}

export function loadTemplates():TemplateStore | null
{
    try{
        const raw = localStorage.getItem(TEMPLATES_KEY);
        return raw ? (JSON.parse(raw) as TemplateStore) : null;
    }
    catch{
        return null;
    }
}

export function saveTemplates(store:TemplateStore):void
{
    try{
        localStorage.setItem(TEMPLATES_KEY,JSON.stringify(store));
    }
    catch{
        // ignore
    }
}