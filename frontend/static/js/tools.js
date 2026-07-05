const Tools = (() => {
  const TOOL_CONFIG = {
    chat: {
      label: 'Chat com IA',
      isChat: true,
    },
    upload: {
      label: 'Chat com Arquivo',
      isChat: true,
    },
    summarize: {
      label: 'Resumo Automático',
      fields: [{ id: 'text', label: 'Texto para resumir', type: 'textarea', placeholder: 'Cole o texto aqui...' }],
      submit: 'Gerar Resumo',
      call: (vals) => API.tools.summarize(vals.text),
    },
    translate: {
      label: 'Tradução',
      fields: [
        { id: 'text', label: 'Texto para traduzir', type: 'textarea', placeholder: 'Cole o texto aqui...' },
        {
          id: 'language', label: 'Idioma de destino', type: 'select',
          options: ['Inglês', 'Espanhol', 'Francês', 'Alemão', 'Italiano', 'Japonês', 'Chinês', 'Russo', 'Árabe', 'Português'],
        },
      ],
      submit: 'Traduzir',
      call: (vals) => API.tools.translate(vals.text, vals.language),
    },
    generate: {
      label: 'Gerador de Texto',
      fields: [
        {
          id: 'content_type', label: 'Tipo de conteúdo', type: 'select',
          options: [
            { value: 'email', label: 'E-mail profissional' },
            { value: 'article', label: 'Artigo' },
            { value: 'linkedin', label: 'Post LinkedIn' },
            { value: 'description', label: 'Descrição profissional' },
          ],
        },
        { id: 'context', label: 'Contexto / Tema', type: 'textarea', placeholder: 'Descreva o que deseja gerar...' },
      ],
      submit: 'Gerar Texto',
      call: (vals) => API.tools.generate(vals.content_type, vals.context),
    },
    'explain-code': {
      label: 'Explicador de Código',
      fields: [{ id: 'code', label: 'Código', type: 'textarea', placeholder: 'Cole seu código aqui...', mono: true }],
      submit: 'Explicar Código',
      call: (vals) => API.tools.explainCode(vals.code),
      showAlt: 'fix-code',
      altLabel: 'Corrigir código',
    },
    'fix-code': {
      label: 'Corretor de Código',
      fields: [{ id: 'code', label: 'Código para corrigir', type: 'textarea', placeholder: 'Cole seu código aqui...', mono: true }],
      submit: 'Corrigir Código',
      call: (vals) => API.tools.fixCode(vals.code),
      showAlt: 'explain-code',
      altLabel: 'Explicar código',
    },
    ideas: {
      label: 'Gerador de Ideias',
      fields: [
        { id: 'topic', label: 'Tema ou área', type: 'textarea', placeholder: 'Ex: aplicativo de saúde para idosos...' },
        { id: 'count', label: 'Número de ideias', type: 'select', options: ['3', '5', '7', '10'] },
      ],
      submit: 'Gerar Ideias',
      call: (vals) => API.tools.ideas(vals.topic, parseInt(vals.count)),
    },
    study: {
      label: 'Assistente de Estudos',
      fields: [
        {
          id: 'mode', label: 'Modo', type: 'select',
          options: [
            { value: 'explain', label: 'Explicar conteúdo' },
            { value: 'questions', label: 'Gerar questões' },
            { value: 'summary', label: 'Resumo de estudos' },
          ],
        },
        { id: 'content', label: 'Conteúdo / Tema', type: 'textarea', placeholder: 'Digite o tema ou cole o texto...' },
        { id: 'count', label: 'Número de questões', type: 'select', options: ['3', '5', '10'], conditional: 'questions' },
      ],
      submit: 'Processar',
      call: (vals) => {
        if (vals.mode === 'explain') return API.tools.studyExplain(vals.content);
        if (vals.mode === 'questions') return API.tools.studyQuestions(vals.content, parseInt(vals.count));
        return API.tools.studySummary(vals.content);
      },
    },
  };

  function buildToolPanel(toolKey) {
    const config = TOOL_CONFIG[toolKey];
    if (!config || config.isChat) return null;

    const wrapper = document.createElement('div');
    wrapper.className = 'tool-form-area';

    const card = document.createElement('div');
    card.className = 'tool-form-card';

    const title = document.createElement('h2');
    title.className = 'tool-form-title';
    title.textContent = config.label;
    card.appendChild(title);

    const fields = {};

    (config.fields || []).forEach(field => {
      const group = document.createElement('div');
      group.className = 'form-group';
      if (field.conditional) {
        group.dataset.conditional = field.conditional;
        group.style.display = 'none';
      }

      const label = document.createElement('label');
      label.className = 'form-label';
      label.setAttribute('for', `tool_${field.id}`);
      label.textContent = field.label;
      group.appendChild(label);

      let input;
      if (field.type === 'textarea') {
        input = document.createElement('textarea');
        input.className = 'tool-textarea';
        if (field.mono) input.style.fontFamily = 'var(--font-mono)';
        input.rows = 6;
        input.placeholder = field.placeholder || '';
      } else if (field.type === 'select') {
        input = document.createElement('select');
        input.className = 'tool-select';
        (field.options || []).forEach(opt => {
          const option = document.createElement('option');
          if (typeof opt === 'object') {
            option.value = opt.value;
            option.textContent = opt.label;
          } else {
            option.value = opt;
            option.textContent = opt;
          }
          input.appendChild(option);
        });
      }

      input.id = `tool_${field.id}`;
      input.setAttribute('aria-label', field.label);
      fields[field.id] = input;
      group.appendChild(input);
      card.appendChild(group);
    });

    const modeSelect = fields['mode'];
    if (modeSelect) {
      modeSelect.addEventListener('change', () => {
        card.querySelectorAll('[data-conditional]').forEach(el => {
          el.style.display = el.dataset.conditional === modeSelect.value ? 'flex' : 'none';
        });
      });
    }

    const submitBtn = document.createElement('button');
    submitBtn.className = 'btn btn-primary';
    submitBtn.id = 'toolSubmitBtn';
    submitBtn.textContent = config.submit || 'Executar';
    card.appendChild(submitBtn);

    wrapper.appendChild(card);

    const resultCard = document.createElement('div');
    resultCard.className = 'tool-result';
    resultCard.id = 'toolResult';
    resultCard.style.display = 'none';

    const resultHeader = document.createElement('div');
    resultHeader.className = 'tool-result-header';
    const resultLabel = document.createElement('span');
    resultLabel.className = 'tool-result-label';
    resultLabel.textContent = 'Resultado';
    const copyBtn = document.createElement('button');
    copyBtn.className = 'btn btn-ghost btn-sm';
    copyBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copiar`;
    copyBtn.addEventListener('click', () => {
      const content = document.getElementById('toolResultContent');
      if (content) {
        navigator.clipboard.writeText(content.textContent);
        if (window.Toast) Toast.show('Copiado para a área de transferência.', 'success');
      }
    });

    resultHeader.appendChild(resultLabel);
    resultHeader.appendChild(copyBtn);

    const resultContent = document.createElement('div');
    resultContent.className = 'tool-result-content';
    resultContent.id = 'toolResultContent';

    resultCard.appendChild(resultHeader);
    resultCard.appendChild(resultContent);
    wrapper.appendChild(resultCard);

    submitBtn.addEventListener('click', async () => {
      const vals = {};
      Object.entries(fields).forEach(([key, el]) => { vals[key] = el.value.trim(); });

      const mainField = Object.values(fields)[0];
      if (mainField && !mainField.value.trim()) {
        if (window.Toast) Toast.show('Preencha o campo principal.', 'error');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.innerHTML = `<span class="spinner"></span> Processando...`;
      resultCard.style.display = 'none';

      try {
        const response = await config.call(vals);
        resultContent.textContent = response.result;
        resultCard.style.display = 'block';
        resultCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (window.History) History.load();
      } catch (err) {
        if (window.Toast) Toast.show(err.message, 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = config.submit || 'Executar';
      }
    });

    return wrapper;
  }

  function getToolLabel(toolKey) {
    return TOOL_CONFIG[toolKey]?.label || 'Chat com IA';
  }

  function isChat(toolKey) {
    return TOOL_CONFIG[toolKey]?.isChat === true;
  }

  return { buildToolPanel, getToolLabel, isChat };
})();
