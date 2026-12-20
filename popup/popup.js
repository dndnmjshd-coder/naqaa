const DEF = { enabled: true, sens: 'medium', blur: 22, hover: true, videos: true };
const $ = s => document.querySelector(s);
const HINTS = {
  low: 'يحجب فقط الشي الواضح تماماً. أقل أخطاء، وممكن يفوّت شوي.',
  medium: 'الخيار الأنسب لمعظم الناس.',
  high: 'يحجب كمان الصور الإيحائية. ممكن يحجب أشياء بريئة أحياناً.',
};
const order = ['low', 'medium', 'high'];
let S = { ...DEF };

const save = patch => { Object.assign(S, patch); chrome.storage.sync.set(patch); render(); };

function render() {
  document.body.classList.toggle('off', !S.enabled);
  $('#orb').setAttribute('aria-pressed', S.enabled);
  $('#state').textContent = S.enabled ? 'الحماية شغّالة' : 'الحماية متوقفة';
  $('#sens').style.setProperty('--i', order.indexOf(S.sens));
  document.querySelectorAll('#sens button').forEach(b => b.setAttribute('aria-checked', b.dataset.v === S.sens));
  $('#hint').textContent = HINTS[S.sens];
  $('#blur').value = S.blur;
  $('#blur').style.setProperty('--p', ((S.blur - 6) / 34) * 100 + '%');
  $('#blurVal').textContent = S.blur;
  $('#hover').setAttribute('aria-checked', S.hover);
  $('#videos').setAttribute('aria-checked', S.videos);
}

let shown = 0;
function countUp(to) {
  const el = $('#count'), from = shown, t0 = performance.now();
  shown = to;
  (function tick(t) {
    const k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(from + (to - from) * e).toLocaleString('ar-EG');
    if (k < 1) requestAnimationFrame(tick);
  })(t0);
}

$('#orb').onclick = e => {
  const o = e.currentTarget; o.classList.remove('pop'); void o.offsetWidth; o.classList.add('pop');
  save({ enabled: !S.enabled });
};
$('#sens').onclick = e => { const v = e.target.dataset?.v; if (v) save({ sens: v }); };
$('#blur').oninput = e => save({ blur: +e.target.value });
for (const id of ['hover', 'videos']) $('#' + id).onclick = () => save({ [id]: !S[id] });
$('#reset').onclick = () => { chrome.storage.local.set({ count: 0 }); countUp(0); };

(async () => {
  S = { ...DEF, ...(await chrome.storage.sync.get(DEF)) };
  render();
  countUp((await chrome.storage.local.get({ count: 0 })).count);
  chrome.storage.onChanged.addListener((c, a) => { if (a === 'local' && c.count) countUp(c.count.newValue); });
})();
