// The menu button is only shown on small screens, and only when scripts run.
const button = document.querySelector('.menu');
const nav = document.getElementById('nav');

document.documentElement.classList.add('js');
button.hidden = false;

function setOpen(open) {
  button.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setOpen(false);
    button.focus();
  }
});
