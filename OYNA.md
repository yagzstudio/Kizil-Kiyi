# Kızıl Kıyı

Windows’ta **Kızıl Kıyı.html** dosyasına çift tıkla. Chrome veya Edge ile oynayabilirsin. İnternet, kurulum ve sunucu gerekmiyor. Başka bilgisayara yalnızca bu HTML dosyasını kopyalaman yeterli.

## İlk tur

1. **Oyuna Başla** ile giriş uçuşunu izle veya **Enter** ile geç. Fare kamerayı döndürür. Tarayıcı fareyi yakalamadıysa sahneye bir kez tıkla.
2. **F** ile kırmızı Volkan GT’ye bin. **W** ile hızlan. Garaj sokağın sağında. **S** ile yavaşla ve turkuaz bölgede **E** ile garaja gir.
3. Üç otomobil ve yedi boyadan birini seç. Turuncu Atlas Tamir alanına girip **E** ile bakım yaptır. İlk görevde bakım ücretsiz.
4. Teslimatta beş sarı noktadan sırayla geç. 80 saniye altındaki teslimata ₺500 bonus verilir. Süreyi aşsan da görevi tamamlayabilirsin.
5. Havaalanında dur, **F** ile in. Pervaneli uçağa yaklaş ve tekrar **F** ile bin. **W** ile hızlanırken **↑** ile yüksel. İlk üç halkada sırasıyla 34, 64 ve 80 metre irtifayı hedefle. Sonrasında **H** ile iniş yardımını açabilir veya kendin dönüp piste inebilirsin.

Görev sırasını izlemeden de şehri gezebilirsin. **M** ile havaalanına, garaja veya Doğu Limanı’na git. Limandaki **E** menüsü sekiz geçiş noktalı Körfez Sprint yarışını başlatır. Hızlı ulaşım aracı geride bırakır ve etkin parkuru sıfırlar. Polis takibindeyken hızlı ulaşım kapanır.

## Tuşlar

| Tuş | İşlev |
| --- | --- |
| W A S D | Yürü, sür veya uçakta yön ver |
| Shift | Koş |
| Boşluk | Yaya zıpla, otomobilde el freni çek, uçakta yüksel |
| Tab | Basılı tut, fareyi istediğin dilime götür ve bırak |
| 1 / 2 / 3 / 4 | Yumruk, tabanca, makineli, pompalı |
| Sol / sağ tık | Yumruk veya ateş / nişan |
| R | Şarjör değiştir |
| F | Araca bin veya durduktan sonra in |
| E | Garaj, tamirhane, sprint veya araç etkileşimi |
| W / S | Gaz / fren, otomobilde geri vites |
| ↑ / ↓ | Uçağı yükselt / alçalt |
| H | Uçakta iniş yardımını aç veya iptal et |
| C | Yaya ve otomobil kamera mesafesi |
| N | Gün batımı, gece, yağmur |
| B | Kıyı FM |
| M | Harita, hedef işaretleme, hızlı ulaşım |
| P veya Esc | Duraklat, ayarlar ve sahile dönüş |

Patlayan lastik aracın gidişini etkiler. Atlas Tamir’de gövde ve lastikleri yenileyebilirsin. Hızlı giderken dönüşte el freniyle kayarak drift puanı kazanabilirsin.

## Kayıt ve performans

Görev aşaması, para, tur rekoru, seçilen garaj aracı ve ayarlar tarayıcının yerel depolamasında saklanır. Tam konum ve devam eden sürüş kaydedilmez. Dosyayı taşımak, tarayıcı değiştirmek veya gizli pencere kullanmak kaydı etkileyebilir.

Oyun WebGL destekli bir bilgisayar, klavye ve fare için tasarlandı. Takılma olursa **P → Ayarlar → Görüntü kalitesi → Performans** seçeneği dinamik yansımaları ve gölgeleri kapatır.

## Kaynaklar

Kaynak sürümü `index.html`, `src/` ve `assets/` dosyalarından oluşur. Tek dosyalık sürümü yeniden oluşturmak için proje klasöründe `node build.cjs` çalıştır. Three.js r152.2 motorunun MIT lisansı `assets/three-LICENSE.txt` içinde ve tek dosyalık sürümde bulunur. Menü illüstrasyonu yerleşik Imagegen ile üretildi. Kullanılan istem `assets/cover-prompt.txt` içinde. Oyun modelleri, binalar, animasyonlar ve sesler kodla oluşturulur.

Bu, tek oyunculu bir 3B tarayıcı prototipidir. Şehir sınırlı boyuttadır. Araç fiziği, yayalar ve polis takibi basitleştirilmiştir. Bina içleri ve çevrimiçi oyun bulunmaz.
