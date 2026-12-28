// İngilizce dil desteği. Türkçe metin anahtar olarak kullanılır.
// Admin'den yeni eklenen metinler burada yoksa Türkçe görünür.
(function () {
  'use strict';
  var lang = 'tr';
  try {
    var q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'tr') localStorage.setItem('ades_lang', q);
    lang = q || localStorage.getItem('ades_lang') || 'tr';
  } catch (e) { /* depolama kapalı */ }
  if (lang !== 'en') lang = 'tr';

  var D = {
    'ADES Medya · Ankara foto ve video prodüksiyonu': 'ADES Medya · Photo and video production in Ankara',
    'Fotoğraflar': 'Photos', 'Menü': 'Menu', 'Kapat': 'Close', 'Geç': 'Skip',
    'Projeyi aç': 'Open project', 'Temsili görsel': 'Illustrative image', 'Durdur': 'Pause', 'Oynat': 'Play', 'Yakında': 'Coming soon',
    'Önceki proje': 'Previous project', 'Sonraki proje': 'Next project', 'Öne çıkan işler': 'Featured work',
    'Konser': 'Concert', 'Festival': 'Festival', 'Konferans': 'Conference', 'Kurumsal': 'Corporate', 'Tanıtım filmi': 'Promo film',
    'Fotoğraf': 'Photography', 'Sosyal medya': 'Social media', 'Sosyal Medya': 'Social media', 'Tasarım': 'Design', 'Marka': 'Branding',
    'Seçilmiş işler': 'Selected work', 'Tümü': 'All', 'Sahne': 'Stage', 'Liste': 'List', 'Kategori': 'Category', 'Görünüm': 'View',
    'Etkinlik': 'Event', 'Video Prodüksiyon': 'Video production', 'Grafik Tasarım': 'Graphic design', 'Web Tasarım': 'Web design',
    'Projeler yakında burada.': 'Projects are coming soon.',
    'Biz kimiz?': 'Who we are',
    'ADES Medya, markalar, kurumlar ve organizasyonlar için yaratıcı medya ve dijital çözümler üreten bir ajanstır. Fotoğraf ve video prodüksiyonu, sosyal medya içerikleri, grafik tasarım, web tasarımı ve marka yönetimi gibi birçok alanda profesyonel hizmet sunuyor, her projeyi özgün bir bakış açısıyla hayata geçiriyoruz.':
      'ADES Medya is an agency creating media and digital work for brands, institutions and organisations. We cover photo and video production, social media content, graphic design, web design and brand management, and we approach every project with its own point of view.',
    'Konferanslardan kurumsal etkinliklere, MUN organizasyonlarından bireysel projelere kadar farklı ölçekte çalışmalar gerçekleştiriyor; kaliteli içerik, yaratıcı fikirler ve güçlü görsel deneyimlerle markaların hikâyelerini etkili bir şekilde anlatmalarına yardımcı oluyoruz.':
      'From conferences to corporate events, from MUN organisations to personal projects, we work at every scale and help brands tell their stories through considered content, fresh ideas and strong visuals.',
    'Ne çekiyoruz': 'What we shoot',
    'Etkinlik ve konser': 'Events and concerts', 'Sahne, seyirci ve kulis. Etkinliğin tamamını kareye taşıyoruz.': 'Stage, crowd and backstage. We capture the whole event.',
    'Konferans ve kurumsal': 'Conferences and corporate', 'Konuşmacılar, paneller ve salon. Kurumun sesini net bir kayda dönüştürüyoruz.': 'Speakers, panels and the room, recorded clearly.',
    'Video prodüksiyon': 'Video production', 'Tanıtım filmleri, etkinlik özetleri ve reklam çekimleri.': 'Promo films, event recaps and commercial shoots.',
    'Kampanya planlaması, çekim ve kanala uygun kurgu.': 'Campaign planning, shooting and edits made for each channel.',
    'Grafik tasarım': 'Graphic design', 'Afiş, baskı ve dijital görseller.': 'Posters, print and digital visuals.',
    'Marka ve kimlik': 'Brand and identity', 'Logo, renk, tipografi ve marka kullanım sistemi.': 'Logo, colour, type and a brand usage system.',
    'Web tasarım': 'Web design', 'Etkinlik ve marka siteleri, sade ve hızlı yapılar.': 'Event and brand websites, lean and fast.',
    'Çekim nasıl ilerliyor': 'How a shoot runs',
    'Planlama': 'Planning', 'Etkinlik öncesi brifing, çekim planı ve ekip ataması.': 'Briefing, shot plan and crew assignment before the event.',
    'Etkinlik günü': 'Event day', 'Sahne, kulis ve seyirci için eş zamanlı çekim.': 'Stage, backstage and crowd covered at the same time.',
    'Seçki ve renk': 'Selection and colour', 'Güçlü kareleri seçiyor, renk ve kurguyu markaya göre düzenliyoruz.': 'We pick the strongest frames and grade and edit to match the brand.',
    'Teslim': 'Delivery', 'Standart teslim süresi 48 saat. Çok günlü festivallerde günlük hızlı seçki.': 'Standard delivery is 48 hours, with daily quick selects at multi-day festivals.',
    'Alandan kareler': 'Frames from the field', 'Son karelerimiz': 'Latest frames', 'Instagram\'da takip et': 'Follow on Instagram',
    'Objektifin arkasındakiler': 'Behind the lens', 'Kurucu & Yönetmen': 'Founder & Director', 'Kurucu & Ajans Başkanı': 'Founder & Agency President',
    'Design&IT Başkanı': 'Head of Design & IT', 'Press Başkanı': 'Head of Press', 'IT Başkanı': 'Head of IT',
    'Birlikte çalıştıklarımız': 'Who we have worked with', 'Yorumlar': 'Testimonials', 'Sahne notları': 'Stage notes',
    'Merak edilenler': 'Questions',
    'Ne kadar önceden rezervasyon yapmalıyız?': 'How far ahead should we book?',
    'Yoğun sezonda (yaz ayları ve festival dönemi) en az 3-4 hafta önceden, diğer dönemlerde 1-2 hafta önceden rezervasyon önerilir.': 'In busy season (summer and festivals) at least 3-4 weeks ahead, otherwise 1-2 weeks.',
    'Fotoğrafları ne zaman teslim alıyoruz?': 'When do we receive the photos?',
    'Standart teslim süremiz 48 saattir. Çok günlü festival etkinliklerinde gün sonu hızlı bir seçki, tam galeri ise 48 saat içinde gelir.': 'Standard delivery is 48 hours. At multi-day festivals a quick selection arrives each evening and the full gallery within 48 hours.',
    'Şehir dışı etkinliklere geliyor musunuz?': 'Do you travel outside Ankara?',
    'Evet, Ankara merkezli çalışıyoruz ama Türkiye genelinde etkinliklere gidiyoruz. Ulaşım ve konaklama teklife dahil edilir.': 'Yes. We are based in Ankara and cover events across Türkiye. Travel and accommodation are included in the quote.',
    'Ekipmanınızı biz mi sağlıyoruz?': 'Do we need to provide equipment?',
    'Hayır, tüm kamera, lens ve ışık ekipmanı bize ait. Mekana özel ekstra ihtiyaçlar varsa önceden konuşuruz.': 'No. All cameras, lenses and lights are ours. We discuss any venue-specific needs in advance.',
    'Ekibe fotoğrafçı olarak nasıl katılabilirim?': 'How can I join as a photographer?',
    'Aşağıdaki "Ekibe katıl" formunu doldurman yeterli. Portfolyonu inceleyip uygun bir etkinlikte seninle iletişime geçiyoruz.': 'Fill in the "Join the team" form below. We review your portfolio and get in touch for a suitable event.',
    'Sahneni': 'Let us shoot', 'çekelim': 'your stage', 'WhatsApp\'tan yaz': 'Message on WhatsApp', 'Ankara, Türkiye': 'Ankara, Türkiye',
    'Form seçimi': 'Choose a form', 'Müsait günler': 'Availability', 'Boş': 'Free', 'Dolu': 'Booked', 'Seçtiğin': 'Your pick', 'Boş bir güne dokun, rezervasyon formuna eklensin. Tarih ekibin onayıyla kesinleşir. Açık tonlu kareler hafta sonu.': 'Tap a free day to add it to the booking form. Dates are confirmed by our team. Lighter squares are weekends.', 'Rezervasyon formuna git': 'Go to the booking form', 'Rezervasyon talebi': 'Booking request', 'Ekibe katıl': 'Join the team',
    'Randevunu şimdi al': 'Book your date', 'Etkinlik tarihini seç, talebini bırak. Ekibimiz e-posta ile dönüp tarihi ve detayları netleştirir.': 'Pick your event date and leave a request. We reply by email to confirm the date and details.',
    'Detaylı fiyat bilgisi e-posta ile paylaşılır': 'Detailed pricing is sent by email', 'Randevu ve çekim planı birlikte netleştirilir': 'We finalise the booking and shot plan together', 'İş günü içinde dönüş yapılır': 'We reply within a business day',
    'Ad Soyad': 'Full name', 'Adın Soyadın': 'Your name', 'E-posta': 'Email', 'ornek@eposta.com': 'you@example.com', 'Telefon': 'Phone', 'Bu alanı doldurman gerekiyor.': 'This field is required.', 'Geçerli bir e-posta adresi gir.': 'Enter a valid email address.',
    'Etkinlik tarihi': 'Event date', '(birden fazla gün seçebilirsin)': '(you can pick several days)', 'Takvimden seç': 'Pick from the calendar', 'En az bir tarih seçmelisin.': 'Pick at least one date.',
    'Üstü çizili günler dolu. Seçilen günlere tekrar tıklayarak kaldırabilirsin.': 'Struck-through days are booked. Click a selected day again to remove it.',
    'Önceki ay': 'Previous month', 'Sonraki ay': 'Next month', 'Pt': 'Mo', 'Sa': 'Tu', 'Ça': 'We', 'Pe': 'Th', 'Cu': 'Fr', 'Ct': 'Sa', 'Pa': 'Su',
    'Etkinlik türü': 'Event type', 'Konser / Kulüp': 'Concert / Club', 'Düğün': 'Wedding', 'Kurumsal Etkinlik': 'Corporate event', 'Diğer': 'Other',
    'Notun': 'Your note', 'Etkinliğin hakkında kısaca bilgi ver...': 'Tell us briefly about your event...', 'Randevu talebi gönder': 'Send booking request', 'Gönderiliyor…': 'Sending…',
    'Talebin alındı': 'Request received', 'En kısa sürede e-posta ile sana dönüş yapacağız.': 'We will reply by email as soon as possible.', 'Lütfen işaretli alanları kontrol et.': 'Please check the highlighted fields.',
    'Ekibe katılmak ister misin?': 'Want to join the team?', 'Objektifin arkasında durmayı seven fotoğrafçı ve videographer arıyoruz. Portfolyonu bırak, uygun bir etkinlikte seni deneyelim.': 'We are looking for photographers and videographers. Leave your portfolio and we will try you out at a suitable event.',
    'Konser ve festival deneyimi şart değil, öğrenmeye açık olman yeter': 'Concert experience is not required, willingness to learn is', 'Kendi ekipmanın varsa belirt, yoksa da sorun değil': 'Mention your own gear if you have any, it is fine if not', 'Hafta sonu ve akşam etkinliklerine uygunluk önemli': 'Weekend and evening availability matters',
    'Devam et': 'Continue', 'Geri': 'Back', 'Alan': 'Role', 'Fotoğrafçı': 'Photographer', 'Kurgu / Renk': 'Editing / Colour', 'Şehir': 'City', 'Portfolyo / Instagram': 'Portfolio / Instagram', 'instagram.com/kullaniciadi': 'instagram.com/username',
    'Kısaca kendinden bahset': 'Tell us about yourself', 'Deneyimin, ilgi alanların, kullandığın ekipman...': 'Your experience, interests and gear...',
    'Neden bu alan?': 'Why this field?', 'Bir deneyimin var mı?': 'Any experience?', 'Neden biz?': 'Why us?',
    'Motivasyon mektubu': 'Motivation letter', '(en az 80 karakter)': '(at least 80 characters)', 'Kendini tanıt, motivasyonunu anlat...': 'Introduce yourself and your motivation...', 'Mektubun en az 80 karakter olmalı.': 'Your letter needs at least 80 characters.',
    'Alan / şehir': 'Role / city', 'Portfolyo': 'Portfolio', 'Mektup': 'Letter', 'Başvuruyu gönder': 'Send application', 'Başvurun bize ulaştı': 'We got your application', 'Kısa süre içinde dönüş yapacağız.': 'We will get back to you soon.',
    'Başa dön': 'Back to top', 'Ana sayfa': 'Home', 'Proje': 'Project', 'Hizmet': 'Service', 'Yıl': 'Year', 'Tüm karelere bak': 'See all photos', 'Galeriler': 'Galleries', 'Galeri': 'Gallery', 'Galeriyi aç': 'Open gallery', 'Süreç': 'Process', 'Diğer işler': 'More work', 'Bu proje bulunamadı': 'Project not found', 'Tüm işlere dön': 'Back to all work', 'Proje yüklenemedi': 'Could not load project',
    'Fotoğraflarını bul': 'Find your photos', 'Katıldığın etkinliği seç, galerine git.': 'Pick the event you attended and open your gallery.', 'Etkinlik ara': 'Search events', 'Aradığın etkinlik listede yok.': 'No event matches your search.', 'Galeri yakında': 'Gallery coming soon', 'Sahne bizi tanıyor': 'The stage knows us', 'Bu etkinliğin galerisi henüz yüklenmedi.': 'The gallery for this event is not up yet.',
    'QR kodu': 'QR code', 'Etkinlik alanında göster ya da bastır, katılımcılar doğrudan bu galeriye gelsin.': 'Show or print it at the venue so guests land straight on this gallery.', 'QR kodu indir': 'Download QR code', 'Bağlantıyı kopyala': 'Copy link', 'Kopyalandı': 'Copied', 'Başka etkinlik': 'Another event'
  };

  var R = [
    [/^(.+), (\d{4})$/, function (m) { return t(m[1]) + ', ' + m[2]; }],
    [/^(\d+) \/ 80 karakter$/, function (m) { return m[1] + ' / 80 characters'; }],
    [/^(\d+) karakter, teşekkürler$/, function (m) { return m[1] + ' characters, thank you'; }],
    [/^(\d+) \/ 4 · (.+)$/, function (m) { var s = { 'Kişisel bilgiler': 'Personal details', 'Deneyim': 'Experience', 'Motivasyon mektubu': 'Motivation letter', 'Özet ve gönder': 'Review and send' }; return m[1] + ' / 4 · ' + (s[m[2]] || m[2]); }],
    [/^(\S+) beğeni$/, function (m) { return m[1] + ' likes'; }],
    [/^Gün (\d+)$/, function (m) { return 'Day ' + m[1]; }],
    [/^Gönderilemedi.*$/, function () { return 'Could not send. Please try again or email iletisim.adesmedia@gmail.com.'; }]
  ];

  function t(s) {
    if (lang !== 'en' || !s) return s;
    var k = s.replace(/\s+/g, ' ').trim();
    if (!k) return s;
    if (D.hasOwnProperty(k)) return s.replace(s.trim(), D[k]);
    for (var i = 0; i < R.length; i++) { var m = k.match(R[i][0]); if (m) return s.replace(s.trim(), R[i][1](m)); }
    return s;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title'];
  function node(n) {
    if (n.nodeType === 3) {
      var p = n.parentNode;
      if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName) || (p.closest && p.closest('[data-no-i18n]'))) return;
      var v = t(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v;
    } else if (n.nodeType === 1) {
      // seçenek değerleri sunucuya Türkçe gitmeye devam etsin
      if (n.nodeName === 'OPTION' && !n.hasAttribute('value')) n.setAttribute('value', n.textContent);
      ATTRS.forEach(function (a) { var x = n.getAttribute(a); if (x) { var y = t(x); if (y !== x) n.setAttribute(a, y); } });
      for (var c = n.firstChild; c; c = c.nextSibling) node(c);
    }
  }

  window.ADES_I18N = { lang: lang, t: t };
  document.documentElement.lang = lang;
  if (lang !== 'en') return;
  node(document.body);
  document.title = t(document.title);
  new MutationObserver(function (list) {
    list.forEach(function (m) {
      if (m.type === 'characterData') node(m.target);
      else m.addedNodes.forEach(node);
    });
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
