// Only a live round needs protecting. Lesson study cards, choosers and completed
// games should behave like ordinary pages, even at the same address.
import { tHtml } from '../i18n/index.js';
import { go } from './nav.js';

export function initQuitGuard(session) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'quit-game';
  button.setAttribute('aria-haspopup', 'dialog');
  button.innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 3H3v14h5M7 10h10m-4-4 4 4-4 4"/></svg>${tHtml('quit.leave')}`;
  document.querySelector('.masthead__tools').append(button);
  button.addEventListener('click', () => go(document.querySelector('#panel [data-action="back"]')?.dataset.href || '/'));

  const dialog = document.createElement('dialog');
  dialog.id = 'quit-dialog';
  dialog.setAttribute('aria-labelledby', 'quit-title');
  dialog.setAttribute('aria-describedby', 'quit-description');
  dialog.innerHTML = `
    <div class="quit-message">
      <h2 id="quit-title">${tHtml('quit.title')}</h2>
      <p id="quit-description">${tHtml('quit.body')}</p>
    </div>
    <div class="quit-actions">
      <button type="button" class="btn btn--primary" data-quit="stay" autofocus>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M4 2.5 13 8l-9 5.5Z"/></svg>${tHtml('quit.stay')}
      </button>
      <button type="button" class="btn" data-quit="leave">${tHtml('quit.leave')}</button>
    </div>`;
  document.body.append(dialog);

  let playing = false;
  let leave = null;
  let position = 0;
  // Reload, closing the tab and leaving the document use the browser's own
  // confirmation. Remove this listener before any approved page load.
  function beforeUnload(e) {
    e.preventDefault();
    e.returnValue = true;
  }
  function setPlaying(on) {
    if (playing === on) return;
    playing = on;
    document.body.classList.toggle('is-playing', on);
    if (on) {
      position = history.state?.surveyIndex ?? 0;
      document.querySelector('#lang-menu')?.removeAttribute('open');
      window.addEventListener('beforeunload', beforeUnload);
    } else {
      window.removeEventListener('beforeunload', beforeUnload);
      leave = null;
      dialog.close();
    }
  }

  function request(action) {
    if (!playing) return action();
    if (leave) return;
    leave = action;
    session().pause();
    dialog.showModal();
  }

  function stay() {
    if (!leave) return;
    leave = null;
    dialog.close();
    session().resume();
  }

  dialog.querySelector('[data-quit="stay"]').addEventListener('click', stay);
  dialog.querySelector('[data-quit="leave"]').addEventListener('click', () => {
    const action = leave;
    setPlaying(false);
    action?.();
  });
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    stay();
  });
  dialog.addEventListener('keydown', (e) => e.stopPropagation());
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) stay();
  });

  // Back and Forward within the app change the address before popstate.
  // Restore the game entry without rebuilding the round or adding a history
  // entry. Only replay the original traversal if the player confirms.
  function traverse() {
    if (!playing) return false;
    const delta = (history.state?.surveyIndex ?? 0) - position;
    if (delta) {
      history.go(-delta);
      if (leave) stay();
      else request(() => history.go(delta));
    }
    return true;
  }

  return { setPlaying, request, traverse, get playing() { return playing; } };
}
