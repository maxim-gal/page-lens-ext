chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_DOMAIN_NOTE') {
    chrome.storage.local.get({ domainNotes: {} }).then(data => {
      const note = data.domainNotes[message.payload.hostname]?.note || '';
      sendResponse({ ok: true, note });
    });
    return true; // Важно для асинхронного ответа!
  }

  if (message.type === 'SAVE_DOMAIN_NOTE') {
    chrome.storage.local.get({ domainNotes: {} }).then(data => {
      const domainNotes = data.domainNotes;
      const host = message.payload.hostname;
      
      if (!message.payload.note.trim()) {
        delete domainNotes[host];
      } else {
        domainNotes[host] = { note: message.payload.note, updatedAt: Date.now() };
      }
      
      chrome.storage.local.set({ domainNotes }).then(() => {
        sendResponse({ ok: true });
      });
    });
    return true;
  }

  if (message.type === 'GET_ALL_NOTES') {
    chrome.storage.local.get({ domainNotes: {} }).then(data => {
      sendResponse({ ok: true, notes: data.domainNotes });
    });
    return true;
  }
});