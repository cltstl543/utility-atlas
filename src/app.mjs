import { calculations, parseInput } from './math.mjs';

const form = document.querySelector('form');
if (form) {
  const cache = form.querySelector('#enable-cache');
  const cacheFields = form.querySelector('#cache-values');
  const cacheError = form.querySelector('#cache-error');
  const output = form.querySelector('output');
  const copy = form.querySelector('#copy');
  const message = form.querySelector('#message');
  const calculate = calculations[form.dataset.tool];
  let resultText;

  function update() {
    message.textContent = '';
    let valid = true;
    if (cache) {
      cacheFields.hidden = !cache.checked;
      cacheError.textContent = '';
    }
    const inputs = [...form.querySelectorAll('input[type=text]')].filter(input => !input.closest('[hidden]'));
    const values = inputs.map(input => {
      const error = document.getElementById(input.id + '-error');
      try {
        const n = parseInput(input.value, input.dataset.kind);
        input.removeAttribute('aria-invalid');
        error.textContent = '';
        return n;
      } catch (e) {
        valid = false;
        input.setAttribute('aria-invalid', 'true');
        error.textContent = e.message;
      }
    });
    copy.disabled = !valid;
    if (!valid) {
      output.textContent = 'Check the highlighted fields.';
      return;
    }
    let rows;
    try {
      rows = calculate(values);
    } catch (error) {
      if (!(error instanceof RangeError) || !cacheError) throw error;
      cacheError.textContent = error.message;
      output.textContent = 'Check the cache counts.';
      copy.disabled = true;
      return;
    }
    resultText = rows.map(([label, value]) => label + ': ' + value).join('\n');
    output.replaceChildren(...rows.map(([label, value]) => {
      const row = document.createElement('span');
      const number = document.createElement('strong');
      number.textContent = value;
      row.append(label, number);
      return row;
    }));
  }

  form.addEventListener('input', update);
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('reset', () => requestAnimationFrame(update));
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(resultText);
      message.textContent = 'Results copied.';
    } catch {
      message.textContent = 'Select the results to copy manually.';
    }
  });
  update();
} else {
  const filters = document.querySelector('#filters');
  filters.hidden = false;
  function filter(selected) {
    for (const button of filters.querySelectorAll('button'))
      button.setAttribute('aria-pressed', String(button === selected));
    for (const card of document.querySelectorAll('[data-group]'))
      card.hidden = !!selected.value && card.dataset.group !== selected.value;
    document.querySelector('#tools h2').firstChild.textContent = (selected.value || 'All tools') + ' ';
    document.querySelector('#tools h2 span').textContent = document.querySelectorAll('[data-group]:not([hidden])').length;
  }
  filters.addEventListener('click', event => {
    const selected = event.target.closest('button');
    if (selected) filter(selected);
  });
  document.querySelector('header a[href="/#tools"]').addEventListener('click', () => filter(filters.querySelector('button')));
  // Original bookmarks pointed to sections on the single-page site.
  function followBookmark() {
    const card = document.getElementById(location.hash.slice(1));
    if (card?.matches('a[data-group]')) location.replace(card.href);
  }
  window.addEventListener('hashchange', followBookmark);
  followBookmark();
}
