// Единое всплывающее уведомление с иконкой (вместо смайликов в тексте)
const ICONS = {
  success: 'fa-circle-check',
  error: 'fa-circle-exclamation',
  info: 'fa-circle-info',
  warning: 'fa-triangle-exclamation'
};

export function showToast(message, type = 'success') {
  if (!message) return;
  const el = document.createElement('div');
  el.className = 'sx-toast sx-toast--' + type;
  el.setAttribute('role', 'status');

  const icon = document.createElement('i');
  icon.className = 'fa-solid ' + (ICONS[type] || ICONS.info);
  const text = document.createElement('span');
  text.textContent = message;
  el.appendChild(icon);
  el.appendChild(text);
  document.body.appendChild(el);

  requestAnimationFrame(() => el.classList.add('is-visible'));
  setTimeout(() => {
    el.classList.remove('is-visible');
    setTimeout(() => el.remove(), 300);
  }, 2800);
}
