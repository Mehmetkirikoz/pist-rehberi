# Kayak pist rehberi

Erciyes, Palandöken ve Yıldıztepe (Çankırı) için etkileşimli pist haritası ve rota bulucu. Telefona yüklenebilen statik web uygulaması (PWA); derleme adımı ve çatı yok, düz HTML, CSS ve JavaScript. Arayüz ve kod adları Türkçe. Kullanıcıyla Türkçe konuş.

## Komutlar
- `npm install`, ilk kez ayrıca `npx playwright install chromium`
- `npm run baslat`: http://localhost:5173 adresinde önizleme
- `npm run kontrol`: bütün rotaları, sayfa hatalarını ve taşmayı dener. Her değişiklikten sonra çalıştır.
- `npm run guncelle`: resmî sitelerden açık/kapalı listelerini okur, `site/durum*.json` dosyalarını yazar

## Dosyalar
- `site/index.html`: giriş ekranı (`#home`), harita (`#map`), panel (`#panel`)
- `site/stil.css`: bütün stiller
- `site/merkezler.js`: `R` nesnesi, merkezlerin verisi
- `site/uygulama.js`: `boot(K)` seçilen merkezi kurar; rota (`dijk`, `solve`), çizim (`draw`), animasyon (`tick`, `loop`). En altta giriş ekranı ve `#erciyes`, `#palandoken`, `#yildiztepe` adres yönlendirmesi
- `site/kayis3d.js`: "Kayışı oynat"ın 3B, kayakçının gözünden görüntüsü; düğmeye basılınca yüklenir (`ac(o)`). WebGL yoksa ya da yüklenemezse `uygulama.js` içindeki harita animasyonu (`loop`) çalışır
- `site/three.js`: three.js 0.188.0'ın yalnızca `kayis3d.js`'in kullandığı parçaları, esbuild ile paketlendi; elle değiştirme. Yeni bir three sınıfı gerekirse dosyanın sonundaki `export` listesine eklenerek yeniden paketlenmeli
- `site/kurulum.js`, `site/sw.js`, `site/manifest.webmanifest`: yükleme ve çevrimdışı çalışma
- `site/durum.json` (Erciyes), `site/durum-palandoken.json`: otomatik yazılır, elle değiştirme. `site/durum-yildiztepe.json` ise elle yazılır; merkez tablo yayımlamıyor
- `guncelle/guncelle.js`: liste okuyucu. Liste eksikse eski dosyayı bırakır, tahmin yazmaz; bu davranışı koru
- `.github/workflows/yayinla.yml`: `main` dalına her gönderimde ve aralık-nisan arasında 09.17, 12.17, 15.17'de (TSİ) listeleri okur, `site/` klasörünü GitHub Pages'e yayınlar

## Merkez verisi (`R`)
- `N`: istasyonlar ve pist ayrımları, `kod: [ad ya da 0, x, y]`. Adı 0 olan nokta yalnızca ayrımdır.
- `L`: `[no, ad, alt, üst, uzunluk m, hız m/sn, tür]`. Alt ve üst boşsa lift yalnızca listede görünür. `gondol` türü iniş yönünde de kullanılabilir.
- `P`: `[kod, zorluk, eğim %, metre/piksel, çizgi]`. Zorluk 0 yeşil, 1 mavi, 2 kırmızı, 3 siyah. Çizgi iniş yönündedir; `N` kodları ve `x,y` noktalarından oluşur, `|` ayrı parça başlatır. Pist kodları en çok 3 karakterdir; daha uzun adlar bağlantı sayılır.
- `LN`: pist uzunlukları (m), `W`: kısa geçişler (üçüncü değer 1 ise tek yönlü), `PR`: hazır rotalar, `S0`: durum dosyası okunamazsa kullanılan liste, `box`: harita sınırı
- `nm` varsa pistler adıyla gösterilir. Hiçbir pistte eğim yoksa eğim yerine uzunluk karşılaştırılır (Palandöken; pist eğimi yayımlanmamış).
- İsteğe bağlı metinler: `sn` (eğim notu), `al` (liste kaynağı), `lt` (liste açıklaması), `cn` (canlı durum linki)

## Yeni merkez eklemek
1. `merkezler.js` içine aynı düzende kayıt ekle.
2. `uygulama.js` sonundaki zemin çizimine ve yer adlarına (`T`) `K == '<merkez>'` dalı ekle.
3. `index.html` içinde giriş kartını ve `#mk` düğmesini ekle.
4. `durum-<merkez>.json` oluştur, `guncelle.js`'e okuyucu yaz, dosya adını `sw.js` içindeki `ILK` listesine ve `yayinla.yml`'deki `git add` satırına ekle.
5. `npm run kontrol`.

## Dikkat
- 3B görüntüdeki çevre temsilîdir ve mesafe kısaltılmıştır; ekrandaki uyarıyı koru.
- Pist, lift ve açık/kapalı bilgisi uydurma; resmî kaynaktan al. Yanlış bilgi dağda tehlikelidir. Listenin saati hep görünsün.
- Merkezlerin harita görsellerini kopyalama; haritalar kendi şematik çizimimiz.
- `site/` içindeki yollar göreli olmalı (site `/pist-rehberi/` altında çalışıyor).
- `site/` dosyalarının adı ya da listesi değişirse `sw.js` içindeki `AD` sürümünü artır.

## Bilinen eksikler
- Kayış yönleri ve kısa geçişler haritalardan yorumlandı, sahada doğrulanmadı.
- Palandöken 11 ve 13C uzunlukları kayak haritasından, ana lift uzunlukları skiresort.com'dan; resmî listedeki değerler tutarsızdı.
- Palandöken listesi GitHub'dan yenilenemiyor: ejder3200.com sunucu isteklerine Cloudflare bot doğrulaması gösteriyor (24 Aralık 2026). Korumayı aşmaya çalışma; çözüm merkezden izin ya da veri erişimi almak. Kullanıcı listelerin kendi bilgisayarından okunmasını istemiyor.
- Yıldıztepe çizgileri uydu görüntüsü ve OpenStreetMap yolundan, eğimleri yükseklik modellerinden hesaplandı; sahada doğrulanmadı. Pist uzunlukları kaynaklarda çelişiyor. Teleski, eğitim ve kızak pistlerinin yeri bulunamadığı için eklenmedi. Ilgaz Dağı ve Yurduntepe Kastamonu sınırında, Çankırı'da değil.
- Erciyes sitesine GitHub'dan ulaşılıyor, ama site geceleri tabloyu kaldırıyor (08.30'a kadar); dolu tabloyla okuma henüz doğrulanmadı.
- Liste bugüne ait değilse uygulama açık sayısı yerine "Bugünün listesi yok" yazar; bu uyarıyı koru.
