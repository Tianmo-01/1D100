import { useEffect,useState } from "react";
import { createSystem } from "./lib/system";
import { loadTemplates,saveTemplates,type TemplateStore } from "./lib/storage";
import type { GameSystem } from "./types/system";
import GmEditor from "./components/GmEditor";

type Tab = 'sheet' | 'gm';

export default function App()
{
    //初始化
    const[store,setStore] = useState<TemplateStore>(() =>
    {
        const saved = loadTemplates();
        if(saved && saved.templates.length > 0)return saved;
        const first = createSystem();
        return {templates:[first],activeId:first.id};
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
        <>
            <header>
                <strong>1D100</strong>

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

                <button onClick={() => setTab('sheet')}>玩家界面</button>
                <button onClick={() => setTab('gm')}>GM界面</button>
            </header>

            <main>
                    {tab === 'gm'?(
                        <GmEditor system={active} onChange={updateActive}/>
                    ):(
                        <section>
                            <h2>玩家界面·车卡人物</h2>
                            <p>下一步实现车卡功能</p>
                        </section>
                    )}

                    <hr />
                    <p>
                        当前模板:<b>{active.name}</b>，集{active.sets.length}个,
                    </p>
            </main>
        </>
    );
}
