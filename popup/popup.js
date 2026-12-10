const els = {
  error: document.getElementById('error'),
  content: document.getElementById('content'),
  hostname: document.getElementById('hostname'),
  wordCount: document.getElementById('wordCount'),
  readingTime: document.getElementById('readingTime'),
  headings: document.getElementById('headings'),
  links: document.getElementById('links'),
  imgsNoAlt: document.getElementById('imgsNoAlt'),
  toggleWidget: document.getElementById('toggleWidget'),
  hlHeadings: document.getElementById('hlHeadings'),
  hlImages: document.getElementById('hlImages'),
  notesList: document.getElementById('notesList')
};

async function sendToActiveTab(msg) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) throw new Error('Нет вкладки');
  return await chrome.tabs.sendMessage(tab.id, msg);
}

async function init() {
  try {
    const stats = await sendToActiveTab({ type: 'GET_STATS' });
    if (!stats) throw new Error('Нет ответа');

    els.error.style.display = 'none';
    els.content.style.display = 'block';

    els.hostname.textContent = stats.hostname;
    els.wordCount.textContent = stats.wordCount;
    els.readingTime.textContent = stats.readingTimeMin;
    els.headings.textContent = stats.headingsCount;
    els.links.textContent = stats.linksCount + ' (' + stats.externalLinksCount + ')';
    els.imgsNoAlt.textContent = stats.imagesWithoutAlt;

    els.hlHeadings.checked = stats.isHeadingsHighlighted;
    els.hlImages.checked = stats.isImagesHighlighted;
  } catch (e) {
    els.content.style.display = 'none';
    els.error.style.display = 'block';
  }

  loadNotes();
}

async function loadNotes() {
  chrome.runtime.sendMessage({ type: 'GET_ALL_NOTES' }, (res) => {
    if (!res?.ok) return;
    els.notesList.textContent = '';
    const notes = res.notes;
    
    if (Object.keys(notes).length === 0) {
      els.notesList.innerHTML = '<li style="color:#888">Нет заметок</li>';
      return;
    }

    for (const [host, data] of Object.entries(notes)) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `https://${host}`;
      a.target = '_blank';
      a.textContent = host;
      
      const btnDel = document.createElement('button');
      btnDel.textContent = 'Удалить';
      btnDel.onclick = async () => {
        chrome.runtime.sendMessage({ 
          type: 'SAVE_DOMAIN_NOTE', 
          payload: { hostname: host, note: '' } 
        }, () => {
          loadNotes();
          // Синхронизация с открытой вкладкой
          sendToActiveTab({ type: 'SYNC_NOTE' }).catch(() => {});
        });
      };

      li.appendChild(a);
      li.appendChild(btnDel);
      els.notesList.appendChild(li);
    }
  });
}

// Обработчики событий popup
els.hlHeadings.addEventListener('change', async (e) => {
  await sendToActiveTab({ type: 'SET_HIGHLIGHT', payload: { target: 'headings', enable: e.target.checked } }).catch(()=>{});
});

els.hlImages.addEventListener('change', async (e) => {
  await sendToActiveTab({ type: 'SET_HIGHLIGHT', payload: { target: 'images', enable: e.target.checked } }).catch(()=>{});
});

els.toggleWidget.addEventListener('click', async () => {
  await sendToActiveTab({ type: 'TOGGLE_WIDGET' }).catch(()=>{});
});

init();