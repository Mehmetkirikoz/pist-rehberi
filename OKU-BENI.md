# Kayak pist rehberi

Telefona uygulama gibi yüklenen site. Kurulum yaklaşık beş adım, ücretsiz.

1. github.com hesabınla giriş yap, **New repository** ile `pist-rehberi` adında **Public** bir depo aç.
2. Açılan sayfada **uploading an existing file** bağlantısına bas. ZIP'i açıp içindekilerin hepsini (`.github`, `guncelle`, `site`, `OKU-BENI.md`) sürükleyip bırak, **Commit changes** de. `.github` klasörünün de yüklendiğini kontrol et.
3. **Settings > Pages > Source** kısmını **GitHub Actions** yap.
4. **Actions > Listeyi yenile ve yayınla > Run workflow** de. (İlk yüklemede kendiliğinden başlayan iş hata verebilir, 3. adım henüz yapılmamıştır.) İş yeşil olunca site `https://KULLANICI-ADIN.github.io/pist-rehberi/` adresinde açılır.
5. Bu adresi telefonda aç:
   - **Android (Chrome):** "Telefona yükle" düğmesine bas ya da menüden "Ana ekrana ekle"yi seç.
   - **iPhone (Safari):** Paylaş > Ana Ekrana Ekle.

Pist listeleri aralık-nisan arasında günde üç kez resmî sitelerden yenilenir. Elle yenilemek için: **Actions > Listeyi yenile ve yayınla > Run workflow**. Liste okunamazsa eski liste, saatiyle birlikte kalır; nedeni o çalışmanın uyarılarında yazar.
