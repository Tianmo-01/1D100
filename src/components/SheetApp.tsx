//车卡：模板管理 + 玩家/GM 两个面板，挂在 App 的 main 里

import { useEffect,useState } from "react";
import { createSystem } from "../lib/system";
import { COC7 } from "../data/coc7";
import { loadTemplates,saveTemplates,type TemplateStore } from "../lib/storage";
import type { GameSystem } from "../types/system";
import GmEditor from "./GmEditor";
import PlayerSheet from "./PlayerSheet";

type Tab = 'sheet' | 'gm';

export default function SheetApp()
{
    //初始化：内置的 coc7 模板始终保留在列表第一位
    const[store,setStore] = useState<TemplateStore>(() =>
    {
        const saved = loadTemplates();
        if(!saved || saved.templates.length === 0)
        {
            return {templates:[COC7],activeId:COC7.id};
        }
        if(saved.templates.some(t => t.id === COC7.id))return saved;
        return {templates:[COC7,...saved.templates],activeId:saved.activeId};
    });

    const [tab,setTab] = useState<Tab>('sheet');

    //保存
    useEffect(() =>
    {
        saveTemplates(store);
    },[store]);

    const active:GameSystem =
        store.templates.find(t => t.id === store.activeId) ?? store.templates[0];

    function newTemplate()
    {
        const created = createSystem();
        setStore({templates:[...store.templates,created],activeId:created.id});
        setTab('gm');
    }

    function removeactive()
    {
        const rest = store.templates.filter(t => t.id !== active.id);
        if(rest.length === 0)
        {
            const created = createSystem();
            setStore({templates:[created],activeId:created.id});
            return;
        }
        setStore({templates:rest,activeId:rest[0].id});
    }

    function switchTemplate(id:string)
    {
        setStore({...store,activeId:id});
    }

    function updateActive(next: GameSystem)
    {
        setStore({
            ...store,
            templates: store.templates.map(t => t.id === next.id ? next : t),
        });
    }

    return(
        <div>
            <div
                style={{
                    display:'flex',
                    flexWrap:'wrap',
                    alignItems:'center',
                    gap:8,
                    marginBottom:12,
                }}
            >
                <select value = {active.id} onChange ={(e) => switchTemplate(e.target.value)}>
                    {store.templates.map(t => (
                        <option key={t.id} value={t.id}>
                            {t.name}
                        </option>
                    ))}
                </select>
                <input
                    value={active.name}
                    placeholder="模板名称"
                    onChange={e => updateActive({ ...active, name: e.target.value })}
                />
                <button onClick={newTemplate}>新建模板</button>
                <button onClick={removeactive}>删除模板</button>

                <button
                    onClick={() => setTab('sheet')}
                    style={{ fontWeight:tab === 'sheet'? 'bold' : 'normal' }}
                >
                    玩家界面
                </button>
                <button
                    onClick={() => setTab('gm')}
                    style={{ fontWeight:tab === 'gm'? 'bold' : 'normal' }}
                >
                    GM界面
                </button>
            </div>

            {tab === 'gm'?(
                <GmEditor system={active} onChange={updateActive}/>
            ):(
                <PlayerSheet key={active.id} system={active}/>
            )}

            <hr />
            <p>
                当前模板：<b>{active.name}</b>，集{active.sets.length}个。
            </p>
        </div>
    );
}
