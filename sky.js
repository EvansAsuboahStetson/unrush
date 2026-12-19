function skyPhase(nowMs        ) {
  const hour = new Date(nowMs).getHours();
  if (hour < 5 || hour >= 20) return 'night';
  if (hour < 8) return 'dawn';
  return hour < 17 ? 'day' : 'dusk';
}
/* global skyPhase */
const root = document.documentElement;
const picker = document.querySelector('select');
const motion = document.querySelector('#motion');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
function update() {
  const auto = picker.value === 'auto';
  const phase = auto ? skyPhase(Date.now()) : picker.value;
  root.dataset.sky = phase;
  document.querySelector('#phase').textContent =
    phase[0].toUpperCase() + phase.slice(1) + (auto ? ' · Local time' : '');
}
picker.onchange = update;
update();
setInterval(update, 30000);
function pause(still) {
  root.classList.toggle('still', still);
  motion.querySelector('span').textContent = still ? 'Play motion' : 'Pause motion';
  motion.querySelector('path').setAttribute('d', still ? 'M7 5L19 12L7 19Z' : 'M9 6v12M15 6v12');
}
pause(preference.matches);
preference.onchange = () => pause(preference.matches);
motion.onclick = () => pause(!root.classList.contains('still'));
const stars = document.querySelector('#stars');
for (let i = 0; i < 185; i++) {
  const star = document.createElement('b');
  star.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;animation-delay:-${Math.random() * 7}s;opacity:${Math.random() * 0.6 + 0.3}`;
  stars.append(star);
}
// Keep the newly opened screen in view after a taller example collapses.
for (const example of document.querySelectorAll('.choices details')) {
  example.querySelector('summary').addEventListener('click', () => {
    requestAnimationFrame(() => {
      if (example.open && matchMedia('(max-width:760px)').matches)
        example.scrollIntoView({ block: 'start' });
    });
  });
}
