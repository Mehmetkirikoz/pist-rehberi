{
  // uygulama olarak yükleme ve çevrimdışı çalışma
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  const q = (i) => document.getElementById(i),
    kurulu = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  let ist = null;
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    ist = e;
    q('kur').hidden = q('kurb').hidden = false;
  });
  addEventListener('appinstalled', () => {
    q('kur').hidden = true;
  });
  q('kurb').onclick = async () => {
    if (!ist) return;
    ist.prompt();
    await ist.userChoice;
    ist = null;
    q('kur').hidden = true;
  };
  if (!kurulu && /iPhone|iPad/.test(navigator.userAgent)) q('kur').hidden = q('kuri').hidden = false;
}
