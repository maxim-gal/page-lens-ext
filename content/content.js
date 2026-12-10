// 1. Сбор статистики страницы
function collectPageStats() {
  const text = document.body.innerText || '';
  const words = text.trim().split(/\s+/).filter(w => w.length > 0).length;
  const readingTime = Math.max(1, Math.ceil(words / 200));
  
  const headings = document.querySelectorAll('h1, h2, h3').length;
  const links = document.querySelectorAll('a[href]');
  const currentHost = location.hostname;
  
  let externalLinks = 0;
  links.forEach(a => {
    try {
      if (new URL(a.href).hostname !== currentHost) externalLinks++;
    } catch (e) {}
  });

  const imgsNoAlt = document.querySelectorAll('img:not([alt]), img[alt=""]').length;

  return {
    title: document.title,
    hostname: currentHost,
    wordCount: words,
    readingTimeMin: readingTime,
    headingsCount: headings,
    linksCount: links.length,
    externalLinksCount: externalLinks,
    imagesWithoutAlt: imgsNoAlt
  };
}

// Состояние
let stats = collectPageStats();
let isCollapsed = false;
let isHeadingsHighlighted = false;
let isImagesHighlighted = false;
let widgetHost = null;
let shadowRoot = null;

// Подсветка
function applyHighlight(type, enable) {
  if (type === 'headings') {
    isHeadingsHighlighted = enable;
    document.querySelectorAll('h1, h2, h3').forEach(el => {
      el.style.outline = enable ? '2px solid #2563eb' : '';
    });
  }
  if (type === 'images') {
    isImagesHighlighted = enable;
    document.querySelectorAll('img:not([alt]), img[alt=""]').forEach(el => {
      el.style.outline = enable ? '3px solid #dc2626' : '';
    });
  }
}

// Создание виджета в Shadow DOM
function mountWidget() {
  if (document.getElementById('page-lens-host')) return;

  widgetHost = document.createElement('div');
  widgetHost.id = 'page-lens-host';
  document.body.appendChild(widgetHost);

  shadowRoot = widgetHost.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = `
    :host { all: initial; position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; font-family: sans-serif; font-size: 13px; color: #1f1f1f; }
    .panel { width: 260px; background: #fff; border: 1px solid #ccc; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); padding: 12px; display: flex; flex-direction: column; gap: 8px; }
    .header { display: flex; justify-content: space-between; align-items: center; font-weight: bold; border-bottom: 1px solid #eee; padding-bottom: 4px; margin-bottom: 4px; }
    button { cursor: pointer; padding: 4px 8px; border: 1px solid #ccc; background: #f9f9f9; border-radius: 4px; font-size: 12px; }
    button:hover { background: #eaeaea; }
    .stat-line { display: flex; justify-content: space-between; font-size: 12px; }
    .stat-line span:last-child { font-weight: bold; }
    .toggles { display: flex; flex-direction: column; gap: 4px; }
    .toggles label { display: flex; align-items: center; gap: 6px; cursor: pointer; font-size: 12px; }
    textarea { width: 100%; height: 60px; resize: vertical; box-sizing: border-box; border: 1px solid #ccc; border-radius: 4px; padding: 4px; font-family: inherit; font-size: 12px; }
    .collapsed .body { display: none; }
  `;

  const panel = document.createElement('div');
  panel.className = 'panel';

  const header = document.createElement('div');
  header.className = 'header';
  
  const title = document.createElement('span');
  title.textContent = 'Page Lens';
  
  const btnCollapse = document.createElement('button');
  btnCollapse.textContent = 'Свернуть';
  btnCollapse.onclick = () => {
    isCollapsed = !isCollapsed;
    panel.classList.toggle('collapsed', isCollapsed);
    btnCollapse.textContent = isCollapsed ? 'Развернуть' : 'Свернуть';
  };
  
  header.appendChild(title);
  header.appendChild(btnCollapse);

  const body = document.createElement('div');
  body.className = 'body';

  // Статистика
  const statsDiv = document.createElement('div');
  function renderStats() {
    statsDiv.textContent = '';
    const metrics = [
      ['Слова', stats.wordCount],
      ['Время чтения (мин)', stats.readingTimeMin],
      ['Заголовки', stats.headingsCount],
      ['Внешние ссылки', stats.externalLinksCount],
      ['Картинки без alt', stats.imagesWithoutAlt]
    ];
    metrics.forEach(([label, val]) => {
      const line = document.createElement('div');
      line.className = 'stat-line';
      const l = document.createElement('span'); l.textContent = label;
      const v = document.createElement('span'); v.textContent = val;
      line.appendChild(l); line.appendChild(v);
      statsDiv.appendChild(line);
    });
  }
  renderStats();

  const btnRefresh = document.createElement('button');
  btnRefresh.textContent = 'Обновить статистику';
  btnRefresh.onclick = () => {
    stats = collectPageStats();
    renderStats();
  };

  // Переключатели подсветки
  const togglesDiv = document.createElement('div');
  togglesDiv.className = 'toggles';

  const lblHeadings = document.createElement('label');
  const cbHeadings = document.createElement('input');
  cbHeadings.type = 'checkbox';
  cbHeadings.onchange = (e) => applyHighlight('headings', e.target.checked);
  lblHeadings.appendChild(cbHeadings);
  lblHeadings.appendChild(document.createTextNode('Подсветить заголовки'));

  const lblImages = document.createElement('label');
  const cbImages = document.createElement('input');
  cbImages.type = 'checkbox';
  cbImages.onchange = (e) => applyHighlight('images', e.target.checked);
  lblImages.appendChild(cbImages);
  lblImages.appendChild(document.createTextNode('Показать img без alt'));

  togglesDiv.appendChild(lblHeadings);
  togglesDiv.appendChild(lblImages);

  // Заметка
  const noteTitle = document.createElement('div');
  noteTitle.textContent = 'Заметка для ' + location.hostname;
  noteTitle.style.fontWeight = 'bold';

  const textarea = document.createElement('textarea');
  textarea.placeholder = 'Введите заметку...';
  
  // Запрос заметки у background
  chrome.runtime.sendMessage({ type: 'GET_DOMAIN_NOTE', payload: { hostname: location.hostname } }, (res) => {
    if (res?.ok) textarea.value = res.note;
  });

  const btnSaveNote = document.createElement('button');
  btnSaveNote.textContent = 'Сохранить заметку';
  const statusMsg = document.createElement('span');
  statusMsg.style.fontSize = '11px';
  statusMsg.style.color = 'green';

  btnSaveNote.onclick = () => {
    chrome.runtime.sendMessage({ 
      type: 'SAVE_DOMAIN_NOTE', 
      payload: { hostname: location.hostname, note: textarea.value } 
    }, (res) => {
      if (res?.ok) {
        statusMsg.textContent = 'Сохранено!';
        setTimeout(() => statusMsg.textContent = '', 2000);
      }
    });
  };

  body.appendChild(statsDiv);
  body.appendChild(btnRefresh);
  body.appendChild(togglesDiv);
  body.appendChild(noteTitle);
  body.appendChild(textarea);
  body.appendChild(btnSaveNote);
  body.appendChild(statusMsg);

  panel.appendChild(header);
  panel.appendChild(body);
  shadowRoot.appendChild(style);
  shadowRoot.appendChild(panel);

  // Слушатель команд от popup
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'GET_STATS') {
      sendResponse({
        ...stats,
        widgetVisible: !widgetHost.style.display || widgetHost.style.display !== 'none',
        isHeadingsHighlighted,
        isImagesHighlighted
      });
    }
    if (message.type === 'TOGGLE_WIDGET') {
      const visible = widgetHost.style.display !== 'none';
      widgetHost.style.display = visible ? 'none' : 'block';
      sendResponse({ ok: true, visible: !visible });
    }
    if (message.type === 'SET_HIGHLIGHT') {
      applyHighlight(message.payload.target, message.payload.enable);
      if (message.payload.target === 'headings') cbHeadings.checked = message.payload.enable;
      if (message.payload.target === 'images') cbImages.checked = message.payload.enable;
      sendResponse({ ok: true });
    }
    if (message.type === 'SYNC_NOTE') {
      textarea.value = '';
      sendResponse({ ok: true });
    }
  });
}

mountWidget();