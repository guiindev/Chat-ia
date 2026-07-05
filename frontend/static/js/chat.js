const Toast = (() => {
  function show(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.setAttribute('role', 'status');
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(12px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }
  return { show };
})();

const Chat = (() => {
  let activeTool = 'chat';
  let isLoading = false;

  function renderMarkdown(text) {
    let html = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
      const id = 'code_' + Math.random().toString(36).slice(2, 8);
      return `<pre><button class="copy-code-btn" onclick="copyCode('${id}')">Copiar</button><code id="${id}">${code.trim()}</code></pre>`;
    });

    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
    html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
    html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
    html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
    html = html.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>');
    html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');
    html = html.replace(/^[-*] (.+)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>[\s\S]+?<\/li>)/g, '<ul>$1</ul>');
    html = html.replace(/<\/ul>\s*<ul>/g, '');
    html = html.replace(/\n\n+/g, '</p><p>');
    html = html.replace(/\n/g, '<br>');

    if (!html.startsWith('<')) html = '<p>' + html + '</p>';
    return html;
  }

  window.copyCode = function (id) {
    const el = document.getElementById(id);
    if (el) {
      navigator.clipboard.writeText(el.textContent);
      Toast.show('Código copiado.', 'success');
    }
  };

  function createMessageElement(role, content) {
    const wrapper = document.createElement('div');
    wrapper.className = `message ${role === 'user' ? 'user' : 'assistant'}`;
    wrapper.setAttribute('role', 'listitem');

    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.setAttribute('aria-hidden', 'true');

    if (role === 'user') {
      const user = API.getUser();
      avatar.textContent = user ? user.name.charAt(0).toUpperCase() : 'U';
    } else {
      avatar.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/></svg>`;
    }

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.innerHTML = role === 'user' ? content.replace(/\n/g, '<br>') : renderMarkdown(content);

    wrapper.appendChild(avatar);
    wrapper.appendChild(bubble);
    return wrapper;
  }

  function appendMessage(role, content) {
    const container = document.getElementById('messagesContainer');
    const welcome = document.getElementById('welcomeScreen');
    if (welcome) welcome.style.display = 'none';
    container.appendChild(createMessageElement(role, content));
    scrollToBottom();
  }

  function scrollToBottom() {
    const area = document.getElementById('chatArea');
    if (area) area.scrollTop = area.scrollHeight;
  }

  function setTyping(visible) {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) indicator.style.display = visible ? 'flex' : 'none';
    if (visible) scrollToBottom();
  }

  function setSendLoading(loading) {
    isLoading = loading;
    const btn = document.getElementById('sendBtn');
    const input = document.getElementById('chatInput');
    if (btn) {
      btn.disabled = loading || !input?.value.trim();
      btn.innerHTML = loading
        ? '<span class="spinner" style="border-color:rgba(255,255,255,0.3);border-top-color:#fff;width:14px;height:14px;"></span>'
        : `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`;
    }
  }

  async function sendMessage() {
    const input = document.getElementById('chatInput');
    const content = input ? input.value.trim() : '';
    if (!content || isLoading) return;

    input.value = '';
    input.style.height = 'auto';
    document.getElementById('sendBtn').disabled = true;

    const uploadedFile = Upload.getUploadedFile();

    appendMessage('user', content);
    setTyping(true);
    setSendLoading(true);

    try {
      let response;

      if (uploadedFile && uploadedFile.extracted_text) {
        response = await API.tools.chatWithFile(uploadedFile.extracted_text, content);
        appendMessage('model', response.result);
        Upload.clearUploadedFile();
        input.placeholder = 'Mensagem para a IA...';
        History.add({ id: response.conversation_id, title: content.slice(0, 60), tool: 'chat' });
      } else {
        response = await API.chat.send(content, History.getCurrentId());
        appendMessage('model', response.ai_message.content);
        History.setActive(response.conversation_id);
        History.add({ id: response.conversation_id, title: response.conversation_title, tool: 'chat' });
      }
    } catch (err) {
      setTyping(false);
      Toast.show(err.message, 'error');
    } finally {
      setTyping(false);
      setSendLoading(false);
    }
  }

  function loadFromHistory(data) {
    const container = document.getElementById('messagesContainer');
    const welcome = document.getElementById('welcomeScreen');
    const toolPanel = document.getElementById('toolPanel');

    container.innerHTML = '';

    if (welcome) {
      const w = welcome.cloneNode(true);
      w.style.display = 'none';
      w.id = 'welcomeScreen';
      container.appendChild(w);
    }

    const tp = document.createElement('div');
    tp.id = 'toolPanel';
    tp.style.display = 'none';
    container.appendChild(tp);

    switchToChat();

    data.messages.forEach(msg => {
      container.appendChild(createMessageElement(msg.role, msg.content));
    });

    History.setActive(data.id);
    document.getElementById('currentToolName').textContent = data.title || 'Chat com IA';
    scrollToBottom();
  }

  function resetToWelcome() {
    const container = document.getElementById('messagesContainer');
    container.innerHTML = `
      <div id="welcomeScreen" class="welcome-screen">
        <div class="welcome-icon"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/><circle cx="9" cy="14" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="14" r="1" fill="currentColor" stroke="none"/></svg></div>
        <h2 class="welcome-title">Como posso ajudar?</h2>
        <p class="welcome-subtitle">Converse com a IA, faça resumos, traduções, gere textos e muito mais.</p>
        <div class="suggestion-chips" id="suggestionChips">
          <button class="suggestion-chip" data-msg="Me explique o que é inteligência artificial">O que é IA?</button>
          <button class="suggestion-chip" data-msg="Crie um resumo sobre machine learning">Resumo sobre ML</button>
          <button class="suggestion-chip" data-msg="Me ajude a escrever um e-mail profissional">E-mail profissional</button>
          <button class="suggestion-chip" data-msg="Quais são as melhores práticas de Python?">Boas práticas Python</button>
        </div>
      </div>
      <div id="toolPanel" style="display:none"></div>`;
    bindSuggestionChips();
    switchToChat();
    document.getElementById('currentToolName').textContent = 'Chat com IA';
  }

  function switchToChat() {
    activeTool = 'chat';
    const inputArea = document.getElementById('inputArea');
    const toolPanel = document.getElementById('toolPanel');
    if (inputArea) inputArea.style.display = 'block';
    if (toolPanel) toolPanel.style.display = 'none';
  }

  function switchTool(toolKey) {
    activeTool = toolKey;
    document.querySelectorAll('.tool-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.tool === toolKey);
      tab.setAttribute('aria-selected', tab.dataset.tool === toolKey);
    });

    document.getElementById('currentToolName').textContent = Tools.getToolLabel(toolKey);

    const inputArea = document.getElementById('inputArea');
    const toolPanel = document.getElementById('toolPanel');
    const welcome = document.getElementById('welcomeScreen');

    if (Tools.isChat(toolKey)) {
      if (inputArea) inputArea.style.display = 'block';
      if (toolPanel) { toolPanel.style.display = 'none'; toolPanel.innerHTML = ''; }
      if (welcome && !document.querySelector('.message')) welcome.style.display = 'flex';
    } else {
      if (inputArea) inputArea.style.display = 'none';
      if (welcome) welcome.style.display = 'none';
      if (toolPanel) {
        toolPanel.style.display = 'block';
        toolPanel.innerHTML = '';
        const panel = Tools.buildToolPanel(toolKey);
        if (panel) toolPanel.appendChild(panel);
      }
    }
  }

  function bindSuggestionChips() {
    document.querySelectorAll('.suggestion-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const input = document.getElementById('chatInput');
        if (input) {
          input.value = chip.dataset.msg;
          input.dispatchEvent(new Event('input'));
          sendMessage();
        }
      });
    });
  }

  function initUserMenu() {
    const user = API.getUser();
    if (!user) return;

    ['userName', 'modalUserName'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = user.name;
    });
    ['userEmail', 'modalUserEmail'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = user.email;
    });
    ['userAvatar', 'modalUserAvatar'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = user.name.charAt(0).toUpperCase();
    });

    // Mostra status da key
    const statusEl = document.getElementById('apiKeyStatus');
    if (statusEl) {
      if (user.has_api_key) {
        statusEl.textContent = '✓ Chave configurada';
        statusEl.style.color = 'var(--color-success, #22c55e)';
      } else {
        statusEl.textContent = 'Nenhuma chave configurada — a IA não funcionará.';
        statusEl.style.color = 'var(--color-warning, #f59e0b)';
      }
    }

    // Toggle mostrar/ocultar key
    const toggleApiKey = document.getElementById('toggleApiKey');
    const apiKeyInput = document.getElementById('apiKeyInput');
    const apiEyeIcon = document.getElementById('apiEyeIcon');
    const apiEyeOffIcon = document.getElementById('apiEyeOffIcon');
    toggleApiKey?.addEventListener('click', () => {
      const isPassword = apiKeyInput.type === 'password';
      apiKeyInput.type = isPassword ? 'text' : 'password';
      if (apiEyeIcon) apiEyeIcon.style.display = isPassword ? 'none' : 'block';
      if (apiEyeOffIcon) apiEyeOffIcon.style.display = isPassword ? 'block' : 'none';
    });

    // Salvar API key
    document.getElementById('saveApiKeyBtn')?.addEventListener('click', async () => {
      const key = apiKeyInput ? apiKeyInput.value.trim() : '';
      const btn = document.getElementById('saveApiKeyBtn');
      if (btn) { btn.disabled = true; btn.textContent = 'Salvando...'; }
      try {
        const updatedUser = await API.auth.setApiKey(key);
        API.setUser({ ...API.getUser(), has_api_key: updatedUser.has_api_key });
        if (statusEl) {
          if (updatedUser.has_api_key) {
            statusEl.textContent = '✓ Chave configurada';
            statusEl.style.color = 'var(--color-success, #22c55e)';
          } else {
            statusEl.textContent = 'Chave removida.';
            statusEl.style.color = 'var(--color-text-muted)';
          }
        }
        if (apiKeyInput) apiKeyInput.value = '';
        Toast.show('Chave da API salva com sucesso.', 'success');
      } catch (err) {
        Toast.show(err.message, 'error');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Salvar'; }
      }
    });

    const userInfo = document.getElementById('userInfo');
    const modal = document.getElementById('userMenuModal');

    userInfo?.addEventListener('click', () => { if (modal) modal.style.display = 'flex'; });
    userInfo?.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') modal.style.display = 'flex'; });

    document.getElementById('closeUserMenu')?.addEventListener('click', () => { modal.style.display = 'none'; });
    modal?.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });

    const logout = () => { API.clearToken(); window.location.href = '/login'; };
    document.getElementById('logoutBtn')?.addEventListener('click', logout);
    document.getElementById('modalLogoutBtn')?.addEventListener('click', logout);

    document.getElementById('deleteAllBtn')?.addEventListener('click', async () => {
      modal.style.display = 'none';
      await History.deleteAll();
    });
  }

  function initSidebar() {
    const toggle = document.getElementById('sidebarToggle');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');

    toggle?.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      overlay.classList.toggle('visible');
    });
    overlay?.addEventListener('click', () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('visible');
    });
  }

  async function init() {
    if (!API.getToken()) {
      window.location.href = '/login';
      return;
    }

    // Valida o token contra o backend antes de continuar
    try {
      const user = await API.auth.me();
      API.setUser(user);
    } catch {
      // Token inválido ou expirado — api.js já redireciona para /login no 401
      return;
    }

    History.load();
    History.initRenameModal();
    Upload.init();
    initUserMenu();
    initSidebar();
    bindSuggestionChips();

    document.getElementById('newChatBtn')?.addEventListener('click', () => {
      History.clearActive();
      resetToWelcome();
      Upload.clearUploadedFile();
    });

    document.querySelectorAll('.tool-tab').forEach(tab => {
      tab.addEventListener('click', () => switchTool(tab.dataset.tool));
    });

    const input = document.getElementById('chatInput');
    const sendBtn = document.getElementById('sendBtn');

    input?.addEventListener('input', () => {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 180) + 'px';
      if (sendBtn) sendBtn.disabled = !input.value.trim() || isLoading;
    });

    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (!isLoading && input.value.trim()) sendMessage();
      }
    });

    sendBtn?.addEventListener('click', () => { if (!isLoading) sendMessage(); });
  }

  return { init, loadFromHistory, resetToWelcome, appendMessage };
})();

document.addEventListener('DOMContentLoaded', () => Chat.init());
