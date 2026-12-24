// Season buttons: setSeason lives in index.html so the first picture is chosen before anything is drawn.
const seasons = document.querySelectorAll('.seasons button');
for (const b of seasons) {
  b.setAttribute('aria-pressed', b.dataset.season === document.documentElement.dataset.season);
  b.onclick = () => setSeason(b.dataset.season);
}

// Flying Pig opens in the first screen. On phones, and when someone asks for a new tab, the links simply go to /flying-pig/.
const header = document.getElementById('top'), stage = document.getElementById('stage');
const phone = matchMedia('(hover: none) and (pointer: coarse), (max-width: 760px)');
let opener;

function play(e) {
  if (phone.matches || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  opener = e.currentTarget;
  scrollTo({ top: 0, behavior: 'instant' });
  if (!stage.querySelector('iframe')) {
    const game = document.createElement('iframe');
    game.src = 'flying-pig/';
    game.title = 'Flying Pig';
    game.allow = 'autoplay; fullscreen';
    game.onload = () => game.contentWindow.focus(); // so the keys work straight away
    stage.append(game);
  }
  stage.hidden = false;
  header.classList.add('playing');
}

function quit() {
  stage.querySelector('iframe')?.remove(); // also stops the music
  stage.hidden = true;
  header.classList.remove('playing');
  opener?.focus({ preventScroll: true });
}

for (const a of document.querySelectorAll('[data-play]')) a.addEventListener('click', play);
document.getElementById('quit').onclick = quit;
