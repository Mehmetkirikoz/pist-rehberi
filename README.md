# Kayak pist rehberi

Erciyes, Palandöken ve Yıldıztepe (Çankırı) için pist haritası ve rota bulucu. Telefona uygulama gibi yüklenir, internet olmadan da açılır.

Site: https://mehmetkirikoz.github.io/pist-rehberi/

## Bilgisayarda çalıştırma

Gerekenler: [Node.js](https://nodejs.org) (LTS) ve [Git](https://git-scm.com).

```
npm install
npx playwright install chromium
npm run baslat
```

Sonra http://localhost:5173 adresini aç. Değişiklikten sonra `npm run kontrol` çalıştır.

## Yayınlama

`main` dalına gönderilen her değişiklik kendiliğinden yayınlanır. İlk kurulumda deponun **Settings > Pages > Source** ayarı **GitHub Actions** olmalı.

Bağımsız bir projedir; kayak merkezleriyle resmî bir bağı yoktur.
