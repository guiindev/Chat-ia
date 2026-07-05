const Upload = (() => {
  let uploadedFileData = null;

  function getUploadedFile() {
    return uploadedFileData;
  }

  function clearUploadedFile() {
    uploadedFileData = null;
    const bar = document.getElementById('filePreviewBar');
    if (bar) bar.style.display = 'none';
  }

  function showFilePreview(filename) {
    const bar = document.getElementById('filePreviewBar');
    const name = document.getElementById('filePreviewName');
    if (!bar || !name) return;
    name.textContent = filename;
    bar.style.display = 'flex';
  }

  async function handleFileSelect(file) {
    if (!file) return;

    const allowed = ['application/pdf', 'text/plain', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    const allowedExt = ['pdf', 'txt', 'docx'];
    const ext = file.name.split('.').pop().toLowerCase();

    if (!allowedExt.includes(ext)) {
      if (window.Toast) Toast.show('Tipo de arquivo não suportado. Use PDF, TXT ou DOCX.', 'error');
      return;
    }

    const maxMB = 10;
    if (file.size > maxMB * 1024 * 1024) {
      if (window.Toast) Toast.show(`Arquivo muito grande. Máximo: ${maxMB}MB.`, 'error');
      return;
    }

    if (window.Toast) Toast.show('Enviando arquivo...', 'info');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await API.files.upload(formData);
      uploadedFileData = response.file;
      showFilePreview(file.name);
      if (window.Toast) Toast.show('Arquivo processado. Faça sua pergunta sobre ele.', 'success');

      const input = document.getElementById('chatInput');
      if (input) {
        input.placeholder = 'Faça uma pergunta sobre o arquivo...';
        input.focus();
      }

      const sendBtn = document.getElementById('sendBtn');
      if (sendBtn) sendBtn.disabled = false;
    } catch (err) {
      if (window.Toast) Toast.show(err.message, 'error');
    }
  }

  function init() {
    const attachBtn = document.getElementById('attachBtn');
    const fileInput = document.getElementById('fileInput');
    const removeBtn = document.getElementById('filePreviewRemove');

    if (attachBtn && fileInput) {
      attachBtn.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) handleFileSelect(file);
        fileInput.value = '';
      });
    }

    if (removeBtn) {
      removeBtn.addEventListener('click', () => {
        clearUploadedFile();
        const input = document.getElementById('chatInput');
        if (input) input.placeholder = 'Mensagem para a IA...';
      });
    }
  }

  return { init, getUploadedFile, clearUploadedFile };
})();
