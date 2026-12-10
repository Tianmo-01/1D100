/* 源文件：ts/chat.ts
 * 浏览器实际加载的是本文件编译后的 js/chat.js。
 * 修改后在 1d100 目录执行：npx -y -p typescript tsc -p tsconfig.json
 */

type Role = 'gm' | 'player';

interface User {
  id: string;
  name: string;
  hue: number;
  role: Role;
}

interface ChatMessage {
  from: string;
  to: string;
  text: string;
  ts: number;
}

(function () {
  'use strict';

  /* 当前用户：role 为 'gm'（GM）或 'player'（玩家） */
  const ME: User = { id: 'me', name: '我', hue: 212, role: 'gm' };

  /* 联系人：role 为 'gm' 或 'player'，按桌上实际成员修改 */
  const USERS: User[] = [
    { id: 'u1', name: '111', hue: 190, role: 'player' },
    { id: 'u2', name: '222', hue: 262, role: 'player' },
    { id: 'u3', name: '333', hue: 330, role: 'player' },
    { id: 'u4', name: '444', hue: 28, role: 'player' }
  ];

  /* 不放置示例对话，页面从空白开始 */
  const messages: ChatMessage[] = [];

  let conv = 'group';

  function getEl<T extends HTMLElement>(id: string): T {
    const el = document.getElementById(id);
    if (!el) throw new Error('缺少页面元素：#' + id);
    return el as T;
  }

  const messagesEl = getEl<HTMLElement>('messages');
  const roomBtn = getEl<HTMLButtonElement>('roomBtn');
  const myRole = getEl<HTMLElement>('myRole');
  const convBtn = getEl<HTMLButtonElement>('convBtn');
  const convAvatar = getEl<HTMLElement>('convAvatar');
  const convLabel = getEl<HTMLElement>('convLabel');
  const convTag = getEl<HTMLElement>('convTag');
  const convMenu = getEl<HTMLElement>('convMenu');
  const input = getEl<HTMLTextAreaElement>('input');
  const composer = getEl<HTMLFormElement>('composer');

  function roleLabel(role: Role): string {
    return role === 'gm' ? 'GM' : '玩家';
  }

  function userById(id: string): User | null {
    return USERS.find(function (user) {
      return user.id === id;
    }) || null;
  }

  function gradient(hue: number): string {
    return 'linear-gradient(140deg, hsl(' + hue + ', 78%, 58%), hsl(' +
      ((hue + 38) % 360) + ', 70%, 46%))';
  }

  function initialOf(name: string): string {
    return Array.from(String(name || '?'))[0] || '?';
  }

  function pad2(value: number): string {
    return String(value).padStart(2, '0');
  }

  function timeText(ts: number): string {
    const date = new Date(ts);
    return pad2(date.getHours()) + ':' + pad2(date.getMinutes());
  }

  function makeTag(role: Role): HTMLSpanElement {
    const tag = document.createElement('span');
    tag.className = 'tag' + (role === 'gm' ? ' gm' : '');
    tag.textContent = roleLabel(role);
    return tag;
  }

  function makeAvatar(user: User, clickable: boolean): HTMLElement {
    let node: HTMLElement;
    if (clickable) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.uid = user.id;
      button.title = '和 ' + user.name + ' 私聊';
      button.setAttribute('aria-label', '和 ' + user.name + ' 私聊');
      node = button;
    } else {
      node = document.createElement('span');
    }
    node.className = 'avatar' + (user.role === 'gm' ? ' gm' : '');
    node.textContent = initialOf(user.name);
    node.style.background = gradient(user.hue);
    return node;
  }

  function visibleMessages(): ChatMessage[] {
    if (conv === 'group') {
      return messages.filter(function (item) {
        return item.to === 'group';
      });
    }
    return messages.filter(function (item) {
      return (item.from === conv && item.to === ME.id) ||
        (item.from === ME.id && item.to === conv);
    });
  }

  function renderSelector(): void {
    if (conv === 'group') {
      convAvatar.className = 'avatar xs';
      convAvatar.textContent = '群';
      convAvatar.style.background = gradient(210);
      convLabel.textContent = '主聊天室';
      convTag.hidden = true;
      roomBtn.textContent = '主聊天室';
      return;
    }

    const partner = userById(conv);
    if (!partner) {
      conv = 'group';
      renderSelector();
      return;
    }

    convAvatar.className = 'avatar xs' + (partner.role === 'gm' ? ' gm' : '');
    convAvatar.textContent = initialOf(partner.name);
    convAvatar.style.background = gradient(partner.hue);
    convLabel.textContent = partner.name;
    convTag.hidden = false;
    convTag.className = 'tag' + (partner.role === 'gm' ? ' gm' : '');
    convTag.textContent = roleLabel(partner.role);
    roomBtn.textContent = '‹ 主聊天室';
  }

  function renderMessages(): void {
    const list = visibleMessages();
    messagesEl.textContent = '';

    if (!list.length) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = conv === 'group'
        ? '还没有消息，发第一条吧。'
        : '还没有聊过，说点什么吧。';
      messagesEl.append(empty);
      return;
    }

    const fragment = document.createDocumentFragment();

    list.forEach(function (item) {
      const mine = item.from === ME.id;
      const sender = mine ? ME : userById(item.from);
      if (!sender) return;

      const row = document.createElement('div');
      row.className = 'msg' + (mine ? ' mine' : '') +
        (sender.role === 'gm' ? ' gm' : '');

      const body = document.createElement('div');
      body.className = 'msg-body';

      const meta = document.createElement('div');
      meta.className = 'meta';
      const who = document.createElement('span');
      who.className = 'who';
      who.textContent = mine ? '我' : sender.name;
      const time = document.createElement('span');
      time.textContent = timeText(item.ts);
      meta.append(who);
      if (sender.role === 'gm') meta.append(makeTag('gm'));
      meta.append(time);

      const bubble = document.createElement('div');
      bubble.className = 'bubble';
      bubble.textContent = item.text;

      body.append(meta, bubble);
      row.append(makeAvatar(sender, !mine), body);
      fragment.append(row);
    });

    messagesEl.append(fragment);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function render(): void {
    renderSelector();
    renderMessages();
  }

  function renderMenu(): void {
    convMenu.textContent = '';

    const groupItem = document.createElement('button');
    groupItem.type = 'button';
    groupItem.className = 'conv-item' + (conv === 'group' ? ' active' : '');
    groupItem.dataset.uid = 'group';

    const groupAvatar = document.createElement('span');
    groupAvatar.className = 'avatar xs';
    groupAvatar.textContent = '群';
    groupAvatar.style.background = gradient(210);

    const groupName = document.createElement('span');
    groupName.className = 'name';
    groupName.textContent = '主聊天室';

    groupItem.append(groupAvatar, groupName);
    convMenu.append(groupItem);

    USERS.forEach(function (user) {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'conv-item' + (conv === user.id ? ' active' : '');
      item.dataset.uid = user.id;

      const avatar = makeAvatar(user, false);
      avatar.className += ' xs';

      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = user.name;

      item.append(avatar, name, makeTag(user.role));
      convMenu.append(item);
    });
  }

  function openMenu(): void {
    renderMenu();
    convMenu.hidden = false;
    convBtn.setAttribute('aria-expanded', 'true');
  }

  function closeMenu(): void {
    convMenu.hidden = true;
    convBtn.setAttribute('aria-expanded', 'false');
  }

  function openChat(id: string): void {
    if (id !== 'group' && !userById(id)) return;
    conv = id;
    closeMenu();
    render();
    input.focus();
  }

  function autoGrow(): void {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 160) + 'px';
  }

  function send(): void {
    const text = input.value.trim();
    if (!text) return;

    messages.push({
      from: ME.id,
      to: conv === 'group' ? 'group' : conv,
      text: text,
      ts: Date.now()
    });

    input.value = '';
    autoGrow();
    render();
    input.focus();
  }

  roomBtn.addEventListener('click', function () {
    if (conv !== 'group') openChat('group');
  });

  convBtn.addEventListener('click', function (event: MouseEvent) {
    event.stopPropagation();
    if (convMenu.hidden) openMenu();
    else closeMenu();
  });

  convMenu.addEventListener('click', function (event: MouseEvent) {
    const target = event.target as HTMLElement | null;
    if (!target) return;
    const item = target.closest<HTMLElement>('.conv-item');
    if (item && item.dataset.uid) openChat(item.dataset.uid);
  });

  document.addEventListener('click', function (event: MouseEvent) {
    if (convMenu.hidden) return;
    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (target.closest('#convMenu') || target.closest('#convBtn')) return;
    closeMenu();
  });

  document.addEventListener('keydown', function (event: KeyboardEvent) {
    if (event.key === 'Escape') closeMenu();
  });

  messagesEl.addEventListener('click', function (event: MouseEvent) {
    const target = event.target as HTMLElement | null;
    if (!target) return;
    const button = target.closest<HTMLElement>('button.avatar[data-uid]');
    if (button && button.dataset.uid) openChat(button.dataset.uid);
  });

  composer.addEventListener('submit', function (event: Event) {
    event.preventDefault();
    send();
  });

  input.addEventListener('input', autoGrow);
  input.addEventListener('keydown', function (event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      if (event.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      send();
    }
  });

  myRole.textContent = '我是' + roleLabel(ME.role);
  if (ME.role !== 'gm') myRole.classList.add('player');

  render();
  autoGrow();
  input.focus();
})();
