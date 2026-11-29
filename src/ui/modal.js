// ===== النوافذ المخصصة (بدل alert/confirm الأصليين) =====
// نافذة واحدة لكل الاستخدامات: تأكيد خطر (زر أحمر + تراجع) أو إشعار بزر واحد.
// ترجع Promise<boolean> عادة، أو Promise<{ok, checked}> عند تمرير checkboxLabel.
// حبس تركيز + Esc + إعادة التركيز للفاتح.
export function showModal({ title, body, confirmText = 'تأكيد', danger = false, single = false, checkboxLabel = null }) {
  return new Promise((resolve) => {
    const prevFocus = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    const card = document.createElement('div');
    card.className = 'modal-card';
    card.setAttribute('role', 'alertdialog');
    card.setAttribute('aria-modal', 'true');
    const h = document.createElement('h2');
    h.id = 'modalTitle';
    h.textContent = title;
    card.setAttribute('aria-labelledby', 'modalTitle');
    const p = document.createElement('p');
    p.id = 'modalDesc';
    p.textContent = body;
    card.setAttribute('aria-describedby', 'modalDesc');
    card.append(h, p);
    let box = null;
    if (checkboxLabel) {
      const label = document.createElement('label');
      label.className = 'modal-check';
      box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = false;
      const span = document.createElement('span');
      span.textContent = checkboxLabel;
      label.append(box, span);
      card.appendChild(label);
    }
    const actions = document.createElement('div');
    actions.className = 'modal-actions';
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.textContent = confirmText;
    ok.className = danger ? 'btn-danger' : 'btn-primary';
    actions.appendChild(ok);
    let cancel = null;
    if (!single) {
      cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.textContent = 'تراجع';
      cancel.className = 'btn-quiet';
      actions.appendChild(cancel);
    }
    card.appendChild(actions);
    overlay.appendChild(card);
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    const close = (value) => {
      document.body.style.overflow = '';
      overlay.remove();
      if (prevFocus?.focus) prevFocus.focus();
      resolve(checkboxLabel ? { ok: value, checked: box?.checked === true } : value);
    };
    // عند وجود صندوق إقرار: زر التأكيد معطّل وباهت حتى يعلّم المستخدم الصندوق (كقبول سياسة الخصوصية).
    if (checkboxLabel && box) {
      ok.disabled = true;
      box.addEventListener('change', () => { ok.disabled = !box.checked; });
    }
    ok.onclick = () => close(true);
    cancel && (cancel.onclick = () => close(false));
    if (!danger) overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(false); });
    overlay.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(false); return; }
      if (e.key !== 'Tab') return;
      const focusables = [...card.querySelectorAll('button, input[type="checkbox"]')];
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    (danger ? cancel || ok : ok).focus();
  });
}
