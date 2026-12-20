import * as nsfwjs from 'nsfwjs';

const DEF = { enabled: true, sens: 'medium', blur: 22, hover: true, videos: true };
const TH = { low: 0.85, medium: 0.65, high: 0.4 };
let S = { ...DEF };
let modelP, queue = Promise.resolve(), pending = 0;
const model = () => (modelP ||= nsfwjs.load('MobileNetV2'));

const style = document.createElement('style');
style.textContent = `.naqaa-blur{filter:blur(var(--naqaa-b,22px))!important;transition:filter .2s}
html.naqaa-hover .naqaa-blur:hover{filter:none!important}`;
(document.head || document.documentElement).append(style);

function isBad(preds) {
  const m = Object.fromEntries(preds.map(p => [p.className, p.probability]));
  const t = TH[S.sens];
  return Math.max(m.Porn || 0, m.Hentai || 0) >= t || (S.sens === 'high' && (m.Sexy || 0) >= 0.6);
}

function reportCount() {
  if (!pending) return;
  chrome.runtime.sendMessage({ type: 'count', n: pending });
  pending = 0;
}
let t; const bump = () => { pending++; clearTimeout(t); t = setTimeout(reportCount, 1500); };

async function viaBackground(url) {
  const r = await chrome.runtime.sendMessage({ type: 'fetch', url });
  if (!r?.ok) throw new Error('fetch failed');
  const img = new Image(); img.src = r.data; await img.decode(); return img;
}

function scanImg(img) {
  if (!S.enabled || img.dataset.naqaa) return;
  img.dataset.naqaa = 'p';
  img.classList.add('naqaa-blur'); // يتمّوه فوراً لحد ما يخلص الفحص
  queue = queue.then(async () => {
    try {
      if (!img.complete) await img.decode().catch(() => {});
      if (Math.min(img.naturalWidth, img.naturalHeight) < 80) throw 0;
      const m = await model();
      let p;
      try { p = await m.classify(img); }
      catch { p = await m.classify(await viaBackground(img.currentSrc || img.src)); }
      if (isBad(p)) { img.dataset.naqaa = 'b'; bump(); return; }
    } catch {}
    img.dataset.naqaa = 's';
    img.classList.remove('naqaa-blur');
  });
}

const cv = document.createElement('canvas'); cv.width = cv.height = 224;
async function scanVideos() {
  if (!S.enabled || !S.videos) return;
  for (const v of document.querySelectorAll('video')) {
    if (v.paused || v.readyState < 2 || v.videoWidth < 80) continue;
    try {
      cv.getContext('2d').drawImage(v, 0, 0, 224, 224);
      const bad = isBad(await (await model()).classify(cv));
      if (bad && !v.classList.contains('naqaa-blur')) bump();
      v.classList.toggle('naqaa-blur', bad);
    } catch {} // فيديو من مصدر محمي، ما فيني أفحصه
  }
}
setInterval(scanVideos, 1500);

function scanAll(root = document) { root.querySelectorAll('img').forEach(scanImg); }

function apply() {
  document.documentElement.style.setProperty('--naqaa-b', S.blur + 'px');
  document.documentElement.classList.toggle('naqaa-hover', S.hover);
  document.querySelectorAll('[data-naqaa]').forEach(el => { delete el.dataset.naqaa; el.classList.remove('naqaa-blur'); });
  document.querySelectorAll('video.naqaa-blur').forEach(v => v.classList.remove('naqaa-blur'));
  if (S.enabled) scanAll();
}

new MutationObserver(muts => {
  for (const m of muts) {
    if (m.type === 'attributes' && m.target.tagName === 'IMG') { delete m.target.dataset.naqaa; scanImg(m.target); }
    m.addedNodes.forEach(n => {
      if (n.tagName === 'IMG') scanImg(n);
      else if (n.querySelectorAll) scanAll(n);
    });
  }
}).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'srcset'] });

chrome.storage.sync.get(DEF).then(v => { S = v; apply(); });
chrome.storage.onChanged.addListener((ch, area) => {
  if (area !== 'sync') return;
  for (const k in ch) S[k] = ch[k].newValue;
  apply();
});
