'use strict';
const byId = id => document.getElementById(id);
const menuButton = byId('menuButton');
const menu = byId('menu');
const nav = menu.closest('nav');
const navItems = [...menu.querySelectorAll('a'), nav.querySelector('.contact')];
const sections = navItems.map(link => document.querySelector(link.hash));
const music = byId('music');
const settings = byId('settings');
const panel = byId('panel');
const track = byId('track');
const play = byId('play');
const volume = byId('volume');
const message = music.querySelector('.audio-error');
const topButton = byId('topbtn');

function showMenu(open) {
  menu.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
}
function showPanel(open) {
  panel.hidden = !open;
  settings.setAttribute('aria-expanded', String(open));
}
menuButton.hidden = false;
byId('print').hidden = false;
menuButton.addEventListener('click', () => {
  showMenu(!menu.classList.contains('open'));
  if (menu.classList.contains('open')) navItems[0].focus({preventScroll:true});
});
settings.addEventListener('click', () => showPanel(panel.hidden));
document.addEventListener('click', event => {
  if (menu.classList.contains('open')) {
    const link = event.target.closest('a[href^="#"]');
    if (link && menu.contains(link)) {
      const target = byId(link.hash.slice(1));
      if (target) {
        target.setAttribute('tabindex', '-1');
        target.focus({preventScroll:true});
      }
    }
  }
  if (!menuButton.contains(event.target)) showMenu(false);
  if (!music.contains(event.target)) showPanel(false);
});
document.addEventListener('focusin', event => {
  if (!nav.contains(event.target)) showMenu(false);
  if (!music.contains(event.target)) showPanel(false);
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (menu.classList.contains('open')) {
    showMenu(false);
    menuButton.focus({preventScroll:true});
  }
  if (!panel.hidden) {
    showPanel(false);
    settings.focus({preventScroll:true});
  }
});
matchMedia('(max-width:970px)').addEventListener('change', () => showMenu(false));
byId('print').addEventListener('click', () => window.print());
function handleHash() {
  const target = document.getElementById(location.hash.slice(1));
  if (target instanceof HTMLDetailsElement) target.open = true;
}
window.addEventListener('hashchange', handleHash);
handleHash();

let frame = 0;
let active = -1;
function updatePage() {
  frame = 0;
  const maxScroll = document.documentElement.scrollHeight - innerHeight;
  const threshold = Math.max(108, innerHeight * .28);
  let index = 0;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= threshold) index = i;
  });
  if (scrollY >= maxScroll - 2) index = sections.length - 1;
  if (active !== index) {
    navItems[active]?.removeAttribute('aria-current');
    navItems[index].setAttribute('aria-current','location');
    active = index;
  }
  topButton.hidden = scrollY < maxScroll * .2;
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(updatePage);
}
window.addEventListener('scroll', schedule, {passive:true});
window.addEventListener('resize', schedule);
document.querySelectorAll('details').forEach(fold => fold.addEventListener('toggle', schedule));
document.fonts.ready.then(schedule);
updatePage();

const card = document.querySelector('.postcard');
const allowTilt = matchMedia('(prefers-reduced-motion:no-preference) and (hover:hover) and (pointer:fine) and (min-width:761px)');
function resetTilt() {
  card.style.removeProperty('--rx');
  card.style.removeProperty('--ry');
}
card.addEventListener('pointermove', event => {
  if (!allowTilt.matches || event.pointerType !== 'mouse') return;
  const rect = card.getBoundingClientRect();
  card.style.setProperty('--rx', (0.5 - (event.clientY-rect.top)/rect.height) * 12 + 'deg');
  card.style.setProperty('--ry', ((event.clientX-rect.left)/rect.width - 0.5) * 15 + 'deg');
});
card.addEventListener('pointerleave',resetTilt);
card.addEventListener('pointercancel',resetTilt);
allowTilt.addEventListener('change',resetTilt);

// Never resume audibly without an explicit user gesture.
const key = 'cv-du-lich-volume';
try {
  const saved = localStorage.getItem(key);
  if (saved !== null && Number.isFinite(+saved)) volume.value = saved;
} catch {}
function setVolume() {
  track.volume = +volume.value / 100;
  byId('level').value = volume.value + '%';
}
setVolume();
if (Math.abs(track.volume - volume.value / 100) > .01) {
  volume.hidden = true;
  panel.querySelector('label').textContent = 'Dùng nút âm lượng trên thiết bị để điều chỉnh.';
}
volume.addEventListener('input', () => {
  setVolume();
  try { localStorage.setItem(key,volume.value); } catch {}
});
function syncPlayer() {
  const playing = !track.paused && !track.ended;
  if (!playing && matchMedia('(max-width:970px)').matches) showPanel(false);
  const label = playing ? 'Tạm dừng' : 'Bật nhạc';
  play.setAttribute('aria-pressed', String(playing));
  play.setAttribute('aria-label',label + ' · Qua miền thông reo');
  play.title = label + ' · Qua miền thông reo';
  play.querySelector('.playtext').textContent = label;
}
let timeout;
function showAudioError() {
  clearTimeout(timeout);
  showPanel(false);
  message.textContent = 'Chưa phát được nhạc. Hãy thử lại sau.';
  timeout = setTimeout(() => { message.textContent = ''; }, 4000);
  syncPlayer();
}
play.addEventListener('click', async () => {
  message.textContent = '';
  if (!track.paused) {
    track.pause();
    return;
  }
  if (track.error) track.load();
  if (+volume.value === 0) {
    volume.value = 35;
    setVolume();
  }
  try {
    if (!track.currentTime) {
      try {
        const t = Number(sessionStorage.getItem('cv-du-lich-position'));
        if (t > 0 && t < 98) track.currentTime = t;
      } catch {}
    }
    await track.play();
  } catch (e) {
    if (e.name !== 'AbortError') showAudioError();
  }
});
for (const event of ['play','pause','ended']) track.addEventListener(event,syncPlayer);
track.addEventListener('error',showAudioError);
window.addEventListener('pagehide', () => {
  try {sessionStorage.setItem('cv-du-lich-position',String(track.currentTime));} catch {}
  track.pause();
});
music.hidden = false;
syncPlayer();
