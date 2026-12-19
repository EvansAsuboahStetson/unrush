import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { skyPhase } from '../src/domain/sky.ts';
const dir = 'dist/site/';
const read = (path) => readFileSync(path, 'utf8');
const write = (name, data) => writeFileSync(dir + name, data);
mkdirSync(dir, { recursive: true });
for (const asset of ['sky-dusk.jpg', 'sky-day.jpg', 'sky-night.jpg', 'moon.png'])
  copyFileSync('assets/' + asset, dir + asset);
copyFileSync('website/style.css', dir + 'style.css');
write('sky.js', skyPhase.toString() + '\n' + read('website/sky.js'));
const moments = [
  [
    '05-lantern',
    'Set something down',
    'Write a few words, draw a shape, or let a lantern float away empty. Only the paper boat offers a choice to save.',
  ],
  [
    '02-perspective',
    'See it differently',
    'Swipe through 100 questions until one gives you a different angle. You can leave it unanswered.',
  ],
  [
    '08-stars',
    'Notice the moment',
    'Choose one of six little worlds. Follow the moon as time passes, with music or in silence.',
  ],
  [
    '06-close',
    'Close my day',
    'Leave one small step for tomorrow, or end the day without writing a thing.',
  ],
];
for (const [id] of moments) copyFileSync('website/screens/' + id + '.png', dir + id + '.png');
const pages = ['', 'privacy', 'support'];
for (const page of pages) {
  const p = page ? '../' : '';
  const title = page === 'support' ? 'Support' : page ? 'Privacy policy' : 'The world can wait.';
  const links = `<a href="${p}index.html#app">The app</a><a href="${p}privacy/index.html">Privacy</a><a href="${p}support/index.html">Support</a>`;
  const logo = `<a class="brand" href="${p}index.html">unrush.</a>`;
  const header = `<header>${logo}<nav>${links}</nav></header>`;
  let body;
  if (!page) {
    body = `<main><section class="hero">
 ${header}
 <div class="scene" aria-hidden="true"><div class="night"></div><div class="dusk"></div><div class="day"></div><div class="shade"></div><div id="stars"></div><img class="moon" alt="" src="moon.png"></div>
 <div class="intro"><h1>The world can <em>wait.</em></h1>
 <p>A quiet place on your iPhone to slow down,<br> let go, and come back to the moment.</p>
 <a class="cta" href="#app">Explore Unrush</a></div>
 <div class="tools">
 <label class="picker"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 16h20M5 20h14M6 13a6 6 0 0 1 12 0M12 2v2M3 6l2 2M21 6l-2 2"/></svg><span id="phase">Local sky</span><i></i>
 <select aria-label="Choose a sky"><option value="auto">Local time</option><option value="dawn">Dawn</option><option value="day">Day</option><option value="dusk">Dusk</option><option value="night">Night</option></select></label>
 <button id="motion"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg><span>Pause motion</span></button>
 </div></section>
 <section id="app"><div class="choices"><small>Unrush for iPhone</small><h2>What do you need<br> right now?</h2>
 ${moments.map(([id, name, copy], index) => `<details name="activity" ${index ? '' : 'open'}><summary>${name}</summary><p>${copy}</p><div class="phone"><img loading="lazy" src="${id}.png" alt="${name} in Unrush on iPhone"></div></details>`).join('')}
 </div></section>
 <section class="privacy"><h2>A little space of your own.</h2><p>Unrush works offline without an account. Writing is optional, and anything you choose to save stays on your iPhone.</p><a href="privacy/index.html">Read the privacy policy</a></section></main><script src="sky.js"></script>`;
  } else {
    mkdirSync(dir + page, { recursive: true });
    const blocks = read('docs/release/' + page + '-draft.md')
      .trim()
      .split('\n## ')
      .slice(1);
    const support = page === 'support';
    body =
      header +
      `<main class="article"><small>Unrush for iPhone · ${support ? 'Help' : 'Draft for review'}</small><h1>${title}</h1>` +
      (support
        ? ''
        : '<p>This draft covers the solo Unrush 1.0 iPhone app for adults and this website. The operator, effective date and privacy contact are pending.</p>') +
      blocks
        .map((block) => {
          const [q, ...lines] = block.trim().split('\n');
          if (q === 'Websites and support')
            return `<h2>Websites and support</h2><p>This site uses your device clock for the sky. It sets no cookies and uses no analytics. Your sky and motion choices last only for this page visit. A web host receives technical details such as your IP address and the page requested. Other sites opened from Help have their own policies.</p><p>Please keep personal reflections out of support requests. Hosting and support providers, retention periods, deletion procedures and applicable privacy rights still need confirmation before publication.</p>`;
          const a = '<p>' + lines.join('\n').trim().replaceAll('\n\n', '</p><p>') + '</p>';
          return support ? `<details><summary>${q}</summary>${a}</details>` : `<h2>${q}</h2>${a}`;
        })
        .join('') +
      (support
        ? `<h2>Still need help?</h2><p>Direct support isn’t available in this preview. For a technical question, prepare your iOS version, app version and steps to reproduce the issue using a made-up example. Leave out personal thoughts, drawings, ratings and private screenshots.</p>`
        : '') +
      '</main>';
  }
  write(
    (page ? page + '/' : '') + 'index.html',
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Unrush · ${title}</title><link rel="icon" href="${p}moon.png"><link rel="stylesheet" href="${p}style.css"></head><body class="${page ? 'inner' : 'home'}">${body}<footer>${logo}<nav>${links}</nav></footer></body></html>`,
  );
}
