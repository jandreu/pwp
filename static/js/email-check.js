(() => {
  const check = document.getElementById('email-check');
  const start = check.querySelector('button');
  const form = check.querySelector('form');
  const input = form.querySelector('input');
  const submit = form.querySelector('button');
  const status = document.getElementById('email-status');
  const endpoint = '/.netlify/functions/email-check';
  let token;

  function retry() {
    form.hidden = true;
    start.hidden = false;
    start.disabled = false;
    status.textContent = 'The check could not load. Please try again.';
    start.focus();
  }

  async function challenge(expired = false) {
    start.disabled = true;
    status.textContent = 'Loading question…';
    try {
      const response = await fetch(endpoint, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error();
      const data = await response.json();
      token = data.token;
      form.querySelector('label').textContent = `What is ${data.question}?`;
      status.textContent = expired ? 'The previous question expired. Please answer the new one.' : '';
      start.hidden = true;
      form.hidden = false;
      input.value = '';
      input.focus();
    } catch {
      retry();
    }
  }

  start.hidden = false;
  start.addEventListener('click', () => challenge());
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    status.textContent = 'Checking answer…';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        signal: AbortSignal.timeout(15000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, answer: input.value }),
      });
      if (response.status === 410) {
        await challenge(true);
      } else if (response.status === 422) {
        status.textContent = 'That answer was incorrect. Please try again.';
        input.focus();
        input.select();
      } else {
        if (!response.ok) throw new Error();
        const { email } = await response.json();
        const link = document.createElement('a');
        link.href = `mailto:${email}`;
        link.textContent = email;
        form.hidden = true;
        status.replaceChildren(link);
        link.focus();
      }
    } catch {
      retry();
    } finally {
      submit.disabled = false;
    }
  });
})();
