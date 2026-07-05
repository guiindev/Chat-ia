function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(12px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function setLoading(loading) {
  const btn = document.getElementById('submitBtn');
  const text = document.getElementById('submitText');
  const spinner = document.getElementById('submitSpinner');
  if (!btn) return;
  btn.disabled = loading;
  if (text) text.style.display = loading ? 'none' : 'inline';
  if (spinner) spinner.style.display = loading ? 'inline-block' : 'none';
}

function clearErrors() {
  document.querySelectorAll('.form-error').forEach(el => { el.textContent = ''; });
  document.querySelectorAll('.form-input').forEach(el => el.classList.remove('error'));
}

function showFieldError(fieldId, errorId, message) {
  const field = document.getElementById(fieldId);
  const error = document.getElementById(errorId);
  if (field) field.classList.add('error');
  if (error) error.textContent = message;
}

function initPasswordToggle(toggleId, inputId, eyeId, eyeOffId) {
  const btn = document.getElementById(toggleId);
  const input = document.getElementById(inputId);
  if (!btn || !input) return;
  btn.addEventListener('click', () => {
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    const eye = document.getElementById(eyeId);
    const eyeOff = document.getElementById(eyeOffId);
    if (eye) eye.style.display = isPassword ? 'none' : 'block';
    if (eyeOff) eyeOff.style.display = isPassword ? 'block' : 'none';
  });
}

function getPasswordStrength(password) {
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return score;
}

function updateStrengthBars(password) {
  const score = getPasswordStrength(password);
  const classMap = ['', 'active-weak', 'active-medium', 'active-strong', 'active-strong'];
  for (let i = 1; i <= 4; i++) {
    const bar = document.getElementById(`bar${i}`);
    if (!bar) continue;
    bar.className = 'strength-bar';
    if (i <= score) bar.classList.add(classMap[score]);
  }
}

function initLoginPage() {
  if (API.getToken()) {
    window.location.href = '/';
    return;
  }

  initPasswordToggle('togglePassword', 'password', 'eyeIcon', 'eyeOffIcon');

  const form = document.getElementById('loginForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    let valid = true;
    if (!email) { showFieldError('email', 'emailError', 'Informe seu e-mail.'); valid = false; }
    if (!password) { showFieldError('password', 'passwordError', 'Informe sua senha.'); valid = false; }
    if (!valid) return;

    setLoading(true);
    try {
      const data = await API.auth.login(email, password);
      API.setToken(data.access_token);
      API.setUser(data.user);
      window.location.href = '/';
    } catch (err) {
      const formError = document.getElementById('formError');
      if (formError) formError.textContent = err.message;
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  });
}

function initRegisterPage() {
  if (API.getToken()) {
    window.location.href = '/';
    return;
  }

  initPasswordToggle('togglePassword', 'password', 'eyeIcon', 'eyeOffIcon');

  const passwordInput = document.getElementById('password');
  if (passwordInput) {
    passwordInput.addEventListener('input', () => {
      updateStrengthBars(passwordInput.value);
    });
  }

  const toggleConfirm = document.getElementById('toggleConfirm');
  const confirmInput = document.getElementById('confirmPassword');
  if (toggleConfirm && confirmInput) {
    toggleConfirm.addEventListener('click', () => {
      confirmInput.type = confirmInput.type === 'password' ? 'text' : 'password';
    });
  }

  const form = document.getElementById('registerForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirm = document.getElementById('confirmPassword').value;

    let valid = true;
    if (!name) { showFieldError('name', 'nameError', 'Informe seu nome.'); valid = false; }
    if (!email) { showFieldError('email', 'emailError', 'Informe seu e-mail.'); valid = false; }
    if (!password) { showFieldError('password', 'passwordError', 'Informe uma senha.'); valid = false; }
    if (password && password.length < 8) { showFieldError('password', 'passwordError', 'A senha deve ter no mínimo 8 caracteres.'); valid = false; }
    if (password !== confirm) { showFieldError('confirmPassword', 'confirmError', 'As senhas não coincidem.'); valid = false; }
    if (!valid) return;

    setLoading(true);
    try {
      await API.auth.register(name, email, password);
      showToast('Conta criada com sucesso! Redirecionando...', 'success');
      setTimeout(() => { window.location.href = '/login'; }, 1500);
    } catch (err) {
      const formError = document.getElementById('formError');
      if (formError) formError.textContent = err.message;
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  });
}
