const $ = (s) => document.querySelector(s);

/** Builds the flavour buttons, arrows and arrow keys. Returns choose(i); `onChange` gets the new index. */
export function createPicker(flavours, onChange) {
  const picker = $('.picker');
  let active = 0;

  function choose(i) {
    active = (i + flavours.length) % flavours.length;
    const f = flavours[active];
    document.body.dataset.flavour = f.id;
    for (const k of ['deep', 'mid', 'glow', 'ink']) document.documentElement.style.setProperty(`--${k}`, f[k]);
    $('meta[name=theme-color]').content = f.mid;
    $('#flavour-name').textContent = f.name;
    $('#flavour-line').textContent = f.line;
    $('#flavour-sizes').textContent = f.sizes;
    [...picker.children].forEach((b, n) => b.setAttribute('aria-pressed', n === active));
    onChange(active);
  }

  flavours.forEach((f, i) => {
    const b = document.createElement('button'), can = new Image(120, 226);
    b.type = 'button';
    can.alt = ''; can.src = `/images/cans/${f.id}.webp`;
    b.append(f.name, can);
    b.addEventListener('click', () => choose(i));
    picker.append(b);
  });
  $('.prev').addEventListener('click', () => choose(active - 1));
  $('.next').addEventListener('click', () => choose(active + 1));
  $('#flavours').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') choose(active - 1);
    if (e.key === 'ArrowRight') choose(active + 1);
  });
  return choose;
}
