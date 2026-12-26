const $ = (s) => document.querySelector(s);

/** Demo form: checks the address and says so, sends nothing. */
export function initStockForm() {
  $('#stock').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#shop'), ok = input.value.trim() !== '' && input.validity.valid;
    input.setAttribute('aria-invalid', String(!ok));
    $('#shop-note').textContent = ok
      ? 'This is a design concept, so nothing was sent. On the live site your request would go to the sales team.'
      : 'Enter an email address, like you@yourshop.in.';
    if (!ok) input.focus();
  });
}
