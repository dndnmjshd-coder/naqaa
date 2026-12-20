// يجلب الصور من مواقع أخرى (CORS) ويجمع عدّاد الحجب
chrome.runtime.onMessage.addListener((msg, _s, reply) => {
  if (msg.type === 'count') {
    chrome.storage.local.get({ count: 0 }).then(({ count }) =>
      chrome.storage.local.set({ count: count + msg.n }));
  }
  if (msg.type === 'fetch') {
    fetch(msg.url).then(r => r.blob()).then(b => {
      const fr = new FileReader();
      fr.onload = () => reply({ ok: true, data: fr.result });
      fr.readAsDataURL(b);
    }).catch(() => reply({ ok: false }));
    return true;
  }
});
