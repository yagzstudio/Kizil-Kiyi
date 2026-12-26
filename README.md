# Kızıl Kıyı · Mercan Körfezi

![Mercan Körfezi](assets/cover.png)

**[Oyunu indir ↓](https://github.com/yagzstudio/Kizil-Kiyi/releases/latest/download/Kizil-Kiyi.zip)**　·　[Kontroller ve görevler](OYNA.md)　·　[Kaynak kod](src/)

Mercan Körfezi’ni yürüyerek, otomobille veya pervaneli uçakla keşfet. Volkan GT’yi garajda kişiselleştir, teslimat rotasını tamamla ya da Doğu Limanı’ndaki sekiz kapılı Körfez Sprint’e katıl.

## Kurulum gerektirmeden oyna

1. **Kizil-Kiyi.zip** dosyasını indir ve klasöre çıkar.
2. **Kızıl Kıyı.html** dosyasını Chrome veya Edge ile aç. Oyun tek kişiliktir ve çevrimdışı çalışır.
3. **Oyuna Başla** seçeneğine tıkla. Giriş uçuşunu Enter ile geçebilir, kırmızı otomobile F ile binebilirsin.

| Sürüş | Uçuş | Şehir |
| :---: | :---: | :---: |
| ![Sürüş](tests/drive.jpg) | ![Uçuş](tests/flight.jpg) | ![Gün batımı](tests/sunset.jpg) |

WebGL destekli bir bilgisayar, klavye ve fare gerekir. Düşük kare hızında **Ayarlar → Görüntü kalitesi → Performans** seçeneğini dene.

## Kaynaktan derleme

Node.js ve npm kurulu bir bilgisayarda depo klasöründen çalıştır.

~~~sh
npm ci
node build.cjs
~~~

Derleme betiği Three.js yükleyicisini ve karakter modelini `assets/hero.js` içine yazar. Ardından kodu, stilleri ve görselleri **Kızıl Kıyı.html** içinde birleştirir. Geliştirme için derlemeden sonra `index.html` dosyasını kullan.

- [src](src/) oyun mantığını, şehir üretimini, karakteri ve sesleri içerir.
- [tests](tests/) tarayıcı testlerini ve kayıtlı ekran görüntülerini içerir.
- [Three.js r152.2 lisansı](assets/three-LICENSE.txt) taşınabilir HTML dosyasına da eklenir.
