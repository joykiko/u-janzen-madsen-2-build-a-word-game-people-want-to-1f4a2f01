// input.js — physical keyboard + on-screen keyboard wiring.
// One delegated click handler covers every [data-key] button; a keydown
// listener covers the real keyboard. Both funnel into the same callbacks.

export function attachInput(root, handlers) {
  root.addEventListener('click', (ev) => {
    const keyBtn = ev.target.closest('[data-key]');
    if (keyBtn) {
      const key = keyBtn.dataset.key;
      if (key === 'enter') handlers.onEnter();
      else if (key === 'back') handlers.onBackspace();
      else handlers.onLetter(key);
      return;
    }
    const actionBtn = ev.target.closest('[data-action]');
    if (actionBtn) handlers.onAction(actionBtn.dataset.action);
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.key === 'Enter') handlers.onEnter();
    else if (ev.key === 'Backspace') handlers.onBackspace();
    else if (/^[a-zA-Z]$/.test(ev.key)) handlers.onLetter(ev.key.toLowerCase());
  });
}
