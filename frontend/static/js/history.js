const History = (() => {
  let currentConversationId = null;
  let pendingRenameId = null;

  function setActiveConversation(id) {
    currentConversationId = id;
    document.querySelectorAll('.history-item').forEach(el => {
      el.classList.toggle('active', parseInt(el.dataset.id) === id);
    });
  }

  function getCurrentConversationId() {
    return currentConversationId;
  }

  function clearActiveConversation() {
    currentConversationId = null;
    document.querySelectorAll('.history-item').forEach(el => el.classList.remove('active'));
  }

  function renderHistoryItem(conversation) {
    const item = document.createElement('div');
    item.className = 'history-item';
    item.dataset.id = conversation.id;
    if (conversation.id === currentConversationId) item.classList.add('active');

    const icon = document.createElement('div');
    icon.className = 'history-item-icon';
    icon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`;

    const title = document.createElement('span');
    title.className = 'history-item-title';
    title.textContent = conversation.title;
    title.title = conversation.title;

    const actions = document.createElement('div');
    actions.className = 'history-item-actions';

    const renameBtn = document.createElement('button');
    renameBtn.className = 'history-action-btn';
    renameBtn.title = 'Renomear';
    renameBtn.setAttribute('aria-label', 'Renomear conversa');
    renameBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'history-action-btn delete';
    deleteBtn.title = 'Excluir';
    deleteBtn.setAttribute('aria-label', 'Excluir conversa');
    deleteBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>`;

    actions.appendChild(renameBtn);
    actions.appendChild(deleteBtn);
    item.appendChild(icon);
    item.appendChild(title);
    item.appendChild(actions);

    item.addEventListener('click', (e) => {
      if (e.target.closest('.history-item-actions')) return;
      loadConversation(conversation.id);
    });

    renameBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openRenameModal(conversation.id, conversation.title);
    });

    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteConversation(conversation.id, item);
    });

    return item;
  }

  async function loadHistory() {
    const list = document.getElementById('historyList');
    const empty = document.getElementById('historyEmpty');
    if (!list) return;

    try {
      const conversations = await API.history.list();
      list.innerHTML = '';

      if (!conversations || conversations.length === 0) {
        const p = document.createElement('p');
        p.id = 'historyEmpty';
        p.style.cssText = 'font-size:13px;color:var(--color-text-muted);text-align:center;padding:20px 10px;';
        p.textContent = 'Nenhuma conversa ainda.';
        list.appendChild(p);
        return;
      }

      conversations.forEach(conv => {
        list.appendChild(renderHistoryItem(conv));
      });
    } catch {
      /* silently fail — user may not be authenticated yet */
    }
  }

  async function loadConversation(id) {
    try {
      const data = await API.history.get(id);
      setActiveConversation(id);
      if (window.Chat) Chat.loadFromHistory(data);
    } catch (err) {
      if (window.Toast) Toast.show(err.message, 'error');
    }
  }

  function openRenameModal(id, currentTitle) {
    pendingRenameId = id;
    const modal = document.getElementById('renameModal');
    const input = document.getElementById('renameInput');
    if (!modal || !input) return;
    input.value = currentTitle;
    modal.style.display = 'flex';
    setTimeout(() => input.focus(), 50);
  }

  function closeRenameModal() {
    const modal = document.getElementById('renameModal');
    if (modal) modal.style.display = 'none';
    pendingRenameId = null;
  }

  async function confirmRename() {
    if (!pendingRenameId) return;
    const input = document.getElementById('renameInput');
    const title = input ? input.value.trim() : '';
    if (!title) return;

    try {
      await API.history.rename(pendingRenameId, title);
      closeRenameModal();
      await loadHistory();
      if (window.Toast) Toast.show('Conversa renomeada.', 'success');
    } catch (err) {
      if (window.Toast) Toast.show(err.message, 'error');
    }
  }

  async function deleteConversation(id, element) {
    try {
      await API.history.delete(id);
      element.remove();
      const list = document.getElementById('historyList');
      if (list && list.children.length === 0) {
        const p = document.createElement('p');
        p.style.cssText = 'font-size:13px;color:var(--color-text-muted);text-align:center;padding:20px 10px;';
        p.textContent = 'Nenhuma conversa ainda.';
        list.appendChild(p);
      }
      if (id === currentConversationId && window.Chat) {
        Chat.resetToWelcome();
        clearActiveConversation();
      }
      if (window.Toast) Toast.show('Conversa excluída.', 'success');
    } catch (err) {
      if (window.Toast) Toast.show(err.message, 'error');
    }
  }

  async function deleteAllConversations() {
    try {
      const result = await API.history.deleteAll();
      await loadHistory();
      if (window.Chat) Chat.resetToWelcome();
      clearActiveConversation();
      if (window.Toast) Toast.show(result.message, 'success');
    } catch (err) {
      if (window.Toast) Toast.show(err.message, 'error');
    }
  }

  function addToHistory(conversation) {
    const list = document.getElementById('historyList');
    if (!list) return;
    const empty = list.querySelector('p');
    if (empty) empty.remove();
    const existing = list.querySelector(`[data-id="${conversation.id}"]`);
    if (existing) {
      existing.querySelector('.history-item-title').textContent = conversation.title;
      return;
    }
    list.insertBefore(renderHistoryItem(conversation), list.firstChild);
  }

  function initRenameModal() {
    document.getElementById('closeRenameModal')?.addEventListener('click', closeRenameModal);
    document.getElementById('cancelRename')?.addEventListener('click', closeRenameModal);
    document.getElementById('confirmRename')?.addEventListener('click', confirmRename);
    document.getElementById('renameInput')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') confirmRename();
      if (e.key === 'Escape') closeRenameModal();
    });
    document.getElementById('renameModal')?.addEventListener('click', (e) => {
      if (e.target === document.getElementById('renameModal')) closeRenameModal();
    });
  }

  return {
    load: loadHistory,
    add: addToHistory,
    setActive: setActiveConversation,
    clearActive: clearActiveConversation,
    getCurrentId: getCurrentConversationId,
    deleteAll: deleteAllConversations,
    initRenameModal,
  };
})();
