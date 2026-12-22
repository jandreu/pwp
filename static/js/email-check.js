(() => {
  const check = document.getElementById('email-check');
  const start = check.querySelector('button');
  const form = check.querySelector('form');
  const submit = form.querySelector('[type=submit]');
  const refresh = document.getElementById('new-check');
  const changeMode = document.getElementById('switch-check');
  const visual = document.getElementById('visual-check');
  const tiles = document.getElementById('shape-tiles');
  const spoken = document.getElementById('audio-check');
  const audio = spoken.querySelector('audio');
  const input = document.getElementById('email-answer');
  const status = document.getElementById('email-status');
  const endpoint = '/api/email-check';
  let token;
  let mode = 'visual';

  function busy(value) {
    form.setAttribute('aria-busy', String(value));
    for (const button of check.querySelectorAll('button')) button.disabled = value;
  }

  function retry(code) {
    busy(false);
    form.hidden = true;
    start.hidden = false;
    status.textContent = code === 429 ? 'Too many requests. Please try again in a minute.' :
      'The check could not load. Please try again.';
    start.focus();
  }

  function tile(src, index) {
    const button = document.createElement('button');
    button.type = 'button';
    button.value = index;
    button.setAttribute('aria-label', `Row ${Math.floor(index / 4) + 1}, column ${index % 4 + 1}`);
    button.setAttribute('aria-pressed', 'false');
    const image = new Image(96, 96);
    image.alt = '';
    image.src = src;
    button.append(image);
    button.addEventListener('click', () => {
      button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
      status.textContent = '';
    });
    return button;
  }

  async function challenge(expired = false) {
    busy(true);
    audio.pause();
    status.textContent = 'Loading challenge…';
    try {
      const response = await fetch(`${endpoint}?mode=${mode}`, {
        cache: 'no-store', signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) return retry(response.status);
      const data = await response.json();
      token = data.token;
      const isAudio = mode === 'audio';
      visual.hidden = isAudio;
      spoken.hidden = !isAudio;
      input.disabled = !isAudio;
      input.value = '';
      changeMode.textContent = isAudio ? 'Use shapes' : 'Use audio';
      if (isAudio) {
        audio.src = data.audio;
      } else {
        visual.querySelector('img').src = data.sample;
        tiles.replaceChildren(...data.tiles.map(tile));
      }
      start.hidden = true;
      form.hidden = false;
      busy(false);
      status.textContent = expired ? 'That challenge expired. Please complete the new one.' : '';
      (isAudio ? audio : changeMode).focus();
      if (check.getBoundingClientRect().bottom > window.innerHeight) {
        check.scrollIntoView({ block: 'center' });
      }
    } catch {
      retry();
    }
  }

  start.hidden = false;
  start.addEventListener('click', () => challenge());
  refresh.addEventListener('click', () => challenge());
  changeMode.addEventListener('click', () => {
    mode = mode === 'visual' ? 'audio' : 'visual';
    challenge();
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const selected = tiles.querySelectorAll('[aria-pressed=true]');
    const answer = mode === 'audio' ? input.value : Array.from(selected, button => button.value).join(',');
    if (!answer) {
      status.textContent = 'Select the tiles that match the sample.';
      tiles.firstElementChild.focus();
      return;
    }
    busy(true);
    audio.pause();
    status.textContent = 'Checking answer…';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        signal: AbortSignal.timeout(15000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, answer }),
      });
      if (response.status === 410) return challenge(true);
      if (response.status === 422) {
        busy(false);
        status.textContent = 'That answer was incorrect. Please try again.';
        if (mode === 'audio') {
          input.focus();
          input.select();
        } else {
          tiles.firstElementChild.focus();
        }
        status.scrollIntoView({ block: 'nearest' });
        return;
      }
      if (!response.ok) return retry(response.status);
      const { email } = await response.json();
      const link = document.createElement('a');
      link.href = `mailto:${email}`;
      link.textContent = email;
      form.hidden = true;
      status.replaceChildren(link);
      link.focus();
    } catch {
      retry();
    }
  });
})();
