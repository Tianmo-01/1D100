import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, FormEvent, KeyboardEvent } from 'react';

type SenderKind = 'gm' | 'player' | 'character';

type Sender = {
    id: string;
    name: string;
    hue: number;
    kind: SenderKind;
};

type Persona = {
    id: string;
    name: string;
    hue: number;
};

type Message = {
    id: string;
    sender: Sender;
    own: boolean;
    text: string;
    ts: number;
};

type ChatProps = {
    isGM?: boolean;
};

const ME = { id: 'me', name: '我', hue: 212 };
const PERSONA_KEY = '1d100-chat-personas';

const TOPBAR_STYLE: CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    marginBottom: '8px',
};

const GM_TAG_STYLE: CSSProperties = {
    fontSize: '12px',
    lineHeight: 1.6,
    padding: '1px 6px',
    border: '1px solid #999',
    borderRadius: '4px',
};

const MESSAGES_STYLE: CSSProperties = {
    border: '1px solid #999',
    borderRadius: '8px',
    padding: '10px 12px',
    margin: '8px 0 12px',
    minHeight: '180px',
    maxHeight: '360px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    boxSizing: 'border-box',
};

function gradient(hue: number): string {
    return `linear-gradient(140deg, hsl(${hue}, 78%, 58%), hsl(${(hue + 38) % 360}, 70%, 46%))`;
}

function initialOf(name: string): string {
    return Array.from(name)[0] ?? '?';
}

function timeText(ts: number): string {
    const date = new Date(ts);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
}

function messageId(): string {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function personaId(): string {
    return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function hueForName(name: string): number {
    let hue = 0;
    for (const char of name) {
        hue = (hue * 31 + (char.codePointAt(0) ?? 0)) % 360;
    }
    return hue;
}

function loadPersonas(): Persona[] {
    try {
        const raw = localStorage.getItem(PERSONA_KEY);
        if (!raw) return [];

        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];

        return parsed
            .filter((item): item is Partial<Persona> => typeof item === 'object' && item !== null)
            .filter((item) => typeof item.id === 'string' && typeof item.name === 'string')
            .map((item) => ({
                id: item.id as string,
                name: (item.name as string).slice(0, 16),
                hue: typeof item.hue === 'number' ? item.hue : 0,
            }));
    } catch {
        return [];
    }
}

export default function Chat({ isGM = true }: ChatProps) {
    const self: Sender = {
        ...ME,
        kind: isGM ? 'gm' : 'player',
    };

    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [personas, setPersonas] = useState<Persona[]>(loadPersonas);
    const [activeId, setActiveId] = useState('me');
    const [creating, setCreating] = useState(false);
    const [personaName, setPersonaName] = useState('');
    const [personaError, setPersonaError] = useState('');
    const listRef = useRef<HTMLDivElement>(null);

    const activePersona = isGM
        ? (personas.find((persona) => persona.id === activeId) ?? null)
        : null;

    const activeSender: Sender = activePersona
        ? {
            id: activePersona.id,
            name: activePersona.name,
            hue: activePersona.hue,
            kind: 'character',
        }
        : self;

    useEffect(() => {
        const list = listRef.current;
        if (list) {
            list.scrollTop = list.scrollHeight;
        }
    }, [messages]);

    useEffect(() => {
        if (!isGM) return;

        try {
            localStorage.setItem(PERSONA_KEY, JSON.stringify(personas));
        } catch {
            /* 无痕模式等场景忽略 */
        }
    }, [personas, isGM]);

    useEffect(() => {
        if (activeId !== 'me' && !personas.some((persona) => persona.id === activeId)) {
            setActiveId('me');
        }
    }, [activeId, personas]);

    function sendMessage() {
        const text = input.trim();
        if (!text) return;

        const message: Message = {
            id: messageId(),
            sender: activeSender,
            own: activeSender.id === self.id,
            text,
            ts: Date.now(),
        };

        setMessages((previous) => [...previous, message]);
        setInput('');
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        sendMessage();
    }

    function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
        if (event.key !== 'Enter' || event.shiftKey) return;
        if (event.nativeEvent.isComposing) return;
        event.preventDefault();
        sendMessage();
    }

    function selectIdentity(id: string) {
        setActiveId(id);
        setCreating(false);
        setPersonaError('');
    }

    function addPersona() {
        const name = personaName.trim().replace(/\s+/g, ' ').slice(0, 16);
        if (!name) {
            setPersonaError('先输入名字');
            return;
        }
        if (name === ME.name || name === '名称' || personas.some((persona) => persona.name === name)) {
            setPersonaError('这个名字已经存在');
            return;
        }

        const persona: Persona = {
            id: personaId(),
            name,
            hue: hueForName(name),
        };

        setPersonas((previous) => [...previous, persona]);
        setActiveId(persona.id);
        setPersonaName('');
        setPersonaError('');
        setCreating(false);
    }

    function removePersona(id: string) {
        setPersonas((previous) => previous.filter((persona) => persona.id !== id));
        if (activeId === id) {
            setActiveId('me');
        }
    }

    return (
        <div className="chat-shell">
            <header className="chat-topbar" style={TOPBAR_STYLE}>
                <span className="chat-room-btn">主聊天室</span>
                {isGM && (
                    <span className="chat-tag chat-tag-gm" style={GM_TAG_STYLE}>GM</span>
                )}
            </header>

            <div className="chat-messages" ref={listRef} style={MESSAGES_STYLE}>
                {messages.length === 0 ? (
                    <div className="chat-empty">还没有消息，发第一条吧。</div>
                ) : (
                    messages.map((message) => {
                        const sender = message.sender;
                        const mine = message.own;
                        const rowClass = `chat-msg${mine ? ' chat-mine' : ''}${sender.kind === 'gm' ? ' chat-gm' : ''}`;

                        return (
                            <div key={message.id} className={rowClass}>
                                <span
                                    className={`chat-avatar${sender.kind === 'gm' ? ' chat-avatar-gm' : ''}`}
                                    style={{ background: gradient(sender.hue) }}
                                >
                                    {initialOf(sender.name)}
                                </span>

                                <div className="chat-msg-body">
                                    <div className="chat-meta">
                                        <span className="chat-who">{mine ? '我' : sender.name}</span>
                                        {sender.kind === 'gm' && (
                                            <span className="chat-tag chat-tag-gm">GM</span>
                                        )}
                                        <span>{timeText(message.ts)}</span>
                                    </div>
                                    <div className="chat-bubble">{message.text}</div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            <form className="chat-composer" onSubmit={handleSubmit}>
                {isGM && (
                    <div className="chat-identity-panel">
                        <div className="chat-identity-bar" role="listbox" aria-label="发言身份">
                            <button
                                className={`chat-identity-chip${activeId === 'me' ? ' chat-identity-active' : ''}`}
                                type="button"
                                onClick={() => selectIdentity('me')}
                            >
                                <span className="chat-identity-name">名称</span>
                            </button>

                            {personas.map((persona) => (
                                <div
                                    key={persona.id}
                                    className={`chat-identity-chip${activeId === persona.id ? ' chat-identity-active' : ''}`}
                                >
                                    <button
                                        className="chat-identity-pick"
                                        type="button"
                                        onClick={() => selectIdentity(persona.id)}
                                    >
                                        <span
                                            className="chat-avatar chat-avatar-xs"
                                            style={{ background: gradient(persona.hue) }}
                                        >
                                            {initialOf(persona.name)}
                                        </span>
                                        <span className="chat-identity-name">{persona.name}</span>
                                    </button>
                                    <button
                                        className="chat-identity-remove"
                                        type="button"
                                        title="删除这个身份"
                                        onClick={() => removePersona(persona.id)}
                                    >
                                        ×
                                    </button>
                                </div>
                            ))}

                            <button
                                className="chat-identity-add"
                                type="button"
                                onClick={() => {
                                    setCreating((open) => !open);
                                    setPersonaError('');
                                }}
                            >
                                {creating ? '收起' : '+ 创建身份'}
                            </button>
                        </div>

                        {creating && (
                            <div className="chat-identity-create">
                                <input
                                    value={personaName}
                                    maxLength={16}
                                    placeholder="新身份名字"
                                    onChange={(event) => {
                                        setPersonaName(event.target.value);
                                        setPersonaError('');
                                    }}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter') {
                                            event.preventDefault();
                                            addPersona();
                                        }
                                    }}
                                />
                                <button className="chat-identity-create-btn" type="button" onClick={addPersona}>
                                    添加
                                </button>
                                <button
                                    className="chat-identity-cancel"
                                    type="button"
                                    onClick={() => {
                                        setCreating(false);
                                        setPersonaName('');
                                        setPersonaError('');
                                    }}
                                >
                                    取消
                                </button>
                                {personaError && <p className="chat-identity-error">{personaError}</p>}
                            </div>
                        )}
                    </div>
                )}

                <div className="chat-input-row">
                    <textarea
                        className="chat-textarea"
                        rows={3}
                        maxLength={2000}
                        placeholder="说点什么…"
                        value={input}
                        onChange={(event) => setInput(event.target.value)}
                        onKeyDown={handleKeyDown}
                    />
                    <button className="chat-send" type="submit">发送</button>
                </div>
            </form>
        </div>
    );
}
