/* Права Легко — version gratuite / version complète.
   Gratuit : billets 1 à 3 (toutes les rubriques qui ne contiennent que ces questions), défi du jour, vocabulaire, lexique,
   et un examen d'essai. Tout le reste demande la version complète.
   - Dans l'appli iPhone (Capacitor) : achats intégrés Apple (abonnement 1 semaine, 1 mois, 3 mois, accès à vie).
     Règle Apple : l'appli iPhone ne parle jamais du site ni d'un autre moyen de paiement.
   - Sur le web : compte par e-mail + paiement par carte (Mir, Visa, Mastercard, СБП) via le serveur (dossier server/).
   - Un compte payé sur le site débloque aussi l'appli iPhone (bouton « J'ai déjà un compte »).
   L'écran est dans un Shadow DOM : le traducteur automatique de l'interface (useEnglish) n'y touche pas. */
(function(){
'use strict';
/* ====== RÉGLAGES À REMPLIR ====== */
const CFG={
  api:'https://api.pdd-azmo.com',          // adresse du serveur (dossier server/) — à remplacer par ton domaine
  terms:'https://api.pdd-azmo.com/legal/terms',
  privacy:'https://api.pdd-azmo.com/legal/privacy',
  freeTickets:3,                           // billets gratuits : 1 à 3
  freeExams:1,                             // examens d'essai gratuits
  ios:{w1:'com.azmo.pdd.w1',m1:'com.azmo.pdd.m1',m3:'com.azmo.pdd.m3',life:'com.azmo.pdd.life'},
  rub:{w1:199,m1:490,m3:990,life:1490}            // prix sur le site (roubles)
};
const PLANS=['m3','m1','w1','life'];
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const NATIVE=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
const IOS=NATIVE&&Capacitor.getPlatform&&Capacitor.getPlatform()==='ios';

/* ====== textes ====== */
const T={
fr:{title:'Version complète',sub:'Les 40 billets, tous les thèmes, les examens en conditions réelles, les pièges et l’analyse.',free:'Gratuit : billets 1 à 3, défi du jour, vocabulaire et un examen d’essai.',w1:'1 semaine',m1:'1 mois',m3:'3 mois',life:'Accès à vie',m3t:'Le plus choisi',lifet:'Paiement unique',pm:'par mois',buy:'Continuer',restore:'Restaurer mes achats',login:'J’ai déjà un compte',email:'Ton e-mail',send:'Recevoir un code',code:'Code à 6 chiffres',ok:'Valider',sent:'Code envoyé. Regarde tes e-mails (et les spams).',card:'Payer par carte',cards:'Mir, Visa, Mastercard, СБП',on:'Version complète active',until:'jusqu’au #',lifeon:'Accès à vie',close:'Fermer',auto:'Abonnement renouvelé automatiquement à la fin de chaque période, sauf annulation au moins 24 h avant. Gestion et annulation dans les réglages de ton compte Apple.',webnote:'Paiement unique pour la durée choisie, sans renouvellement automatique.',terms:'Conditions d’utilisation',privacy:'Confidentialité',legal:'Appli privée et indépendante, éditée en Suisse. Sans lien avec la police, l’administration ou un organisme public.',out:'Se déconnecter',del:'Supprimer mon compte',delc:'Toucher encore pour supprimer',err:'Une erreur est survenue. Réessaie.',net:'Pas de connexion Internet.',thanks:'Merci ! Tout est débloqué.',exam:'Ton examen d’essai gratuit est déjà utilisé.',lock:'Contenu de la version complète',acct:'Compte',manage:'Gérer mon abonnement',none:'Aucun achat trouvé.',badcode:'Code incorrect ou expiré.',wait:'Un instant…',remind:'Ton défi du jour t’attend.',remindt:'Права Легко'},
ru:{title:'Полная версия',sub:'Все 40 билетов, все темы, экзамены в реальных условиях, ловушки и анализ.',free:'Бесплатно: билеты 1–3, задание дня, словарь и один пробный экзамен.',w1:'1 неделя',m1:'1 месяц',m3:'3 месяца',life:'Навсегда',m3t:'Выбирают чаще всего',lifet:'Разовая оплата',pm:'в месяц',buy:'Продолжить',restore:'Восстановить покупки',login:'У меня уже есть аккаунт',email:'Твой e-mail',send:'Получить код',code:'Код из 6 цифр',ok:'Подтвердить',sent:'Код отправлен. Проверь почту (и папку «Спам»).',card:'Оплатить картой',cards:'Мир, Visa, Mastercard, СБП',on:'Полная версия активна',until:'до #',lifeon:'Доступ навсегда',close:'Закрыть',auto:'Подписка продлевается автоматически в конце каждого периода, если не отменить её минимум за 24 часа. Управление и отмена — в настройках аккаунта Apple.',webnote:'Разовая оплата за выбранный срок, без автопродления.',terms:'Условия использования',privacy:'Конфиденциальность',legal:'Частное независимое приложение, разработано в Швейцарии. Не связано с полицией, госорганами или государственными организациями.',out:'Выйти',del:'Удалить аккаунт',delc:'Нажми ещё раз, чтобы удалить',err:'Произошла ошибка. Попробуй ещё раз.',net:'Нет подключения к интернету.',thanks:'Спасибо! Всё открыто.',exam:'Бесплатный пробный экзамен уже использован.',lock:'Доступно в полной версии',acct:'Аккаунт',manage:'Управлять подпиской',none:'Покупки не найдены.',badcode:'Неверный или устаревший код.',wait:'Секунду…',remind:'Задание дня ждёт тебя.',remindt:'Права Легко'},
en:{title:'Full version',sub:'All 40 tickets, every topic, exams in real conditions, traps and analysis.',free:'Free: tickets 1 to 3, daily challenge, vocabulary and one trial exam.',w1:'1 week',m1:'1 month',m3:'3 months',life:'Lifetime access',m3t:'Most popular',lifet:'One-time payment',pm:'per month',buy:'Continue',restore:'Restore purchases',login:'I already have an account',email:'Your e-mail',send:'Get a code',code:'6-digit code',ok:'Confirm',sent:'Code sent. Check your e-mail (and spam).',card:'Pay by card',cards:'Mir, Visa, Mastercard, SBP',on:'Full version active',until:'until #',lifeon:'Lifetime access',close:'Close',auto:'The subscription renews automatically at the end of each period unless cancelled at least 24 hours before. Manage or cancel it in your Apple account settings.',webnote:'One-time payment for the chosen period, no automatic renewal.',terms:'Terms of use',privacy:'Privacy',legal:'Private, independent app made in Switzerland. Not affiliated with the police, the administration or any public body.',out:'Log out',del:'Delete my account',delc:'Tap again to delete',err:'Something went wrong. Try again.',net:'No Internet connection.',thanks:'Thank you! Everything is unlocked.',exam:'Your free trial exam has already been used.',lock:'Part of the full version',acct:'Account',manage:'Manage subscription',none:'No purchases found.',badcode:'Wrong or expired code.',wait:'One moment…',remind:'Your daily challenge is waiting.',remindt:'Права Легко'},
es:{title:'Versión completa',sub:'Los 40 tests, todos los temas, exámenes en condiciones reales, trampas y análisis.',free:'Gratis: tests 1 a 3, reto del día, vocabulario y un examen de prueba.',w1:'1 semana',m1:'1 mes',m3:'3 meses',life:'Acceso de por vida',m3t:'El más elegido',lifet:'Pago único',pm:'al mes',buy:'Continuar',restore:'Restaurar compras',login:'Ya tengo una cuenta',email:'Tu e-mail',send:'Recibir un código',code:'Código de 6 cifras',ok:'Confirmar',sent:'Código enviado. Revisa tu correo (y el spam).',card:'Pagar con tarjeta',cards:'Mir, Visa, Mastercard, SBP',on:'Versión completa activa',until:'hasta el #',lifeon:'Acceso de por vida',close:'Cerrar',auto:'La suscripción se renueva automáticamente al final de cada periodo salvo que se cancele al menos 24 h antes. Gestión y cancelación en los ajustes de tu cuenta de Apple.',webnote:'Pago único por el periodo elegido, sin renovación automática.',terms:'Condiciones de uso',privacy:'Privacidad',legal:'App privada e independiente, creada en Suiza. Sin relación con la policía, la administración ni ningún organismo público.',out:'Cerrar sesión',del:'Eliminar mi cuenta',delc:'Toca otra vez para eliminar',err:'Ha ocurrido un error. Inténtalo de nuevo.',net:'Sin conexión a Internet.',thanks:'¡Gracias! Todo está desbloqueado.',exam:'Ya has usado tu examen de prueba gratuito.',lock:'Incluido en la versión completa',acct:'Cuenta',manage:'Gestionar suscripción',none:'No se encontraron compras.',badcode:'Código incorrecto o caducado.',wait:'Un momento…',remind:'Tu reto del día te espera.',remindt:'Права Легко'},
tr:{title:'Tam sürüm',sub:'40 biletin tamamı, tüm konular, gerçek koşullarda sınavlar, tuzaklar ve analiz.',free:'Ücretsiz: 1–3. biletler, günün görevi, kelime çalışması ve bir deneme sınavı.',w1:'1 hafta',m1:'1 ay',m3:'3 ay',life:'Ömür boyu erişim',m3t:'En çok tercih edilen',lifet:'Tek seferlik ödeme',pm:'aylık',buy:'Devam',restore:'Satın alımları geri yükle',login:'Zaten hesabım var',email:'E-postan',send:'Kod al',code:'6 haneli kod',ok:'Onayla',sent:'Kod gönderildi. E-postanı (ve spam klasörünü) kontrol et.',card:'Kartla öde',cards:'Mir, Visa, Mastercard, SBP',on:'Tam sürüm etkin',until:'# tarihine kadar',lifeon:'Ömür boyu erişim',close:'Kapat',auto:'Abonelik, en az 24 saat önce iptal edilmezse her dönemin sonunda otomatik olarak yenilenir. Yönetim ve iptal Apple hesap ayarlarından yapılır.',webnote:'Seçilen süre için tek seferlik ödeme, otomatik yenileme yok.',terms:'Kullanım koşulları',privacy:'Gizlilik',legal:'İsviçre’de geliştirilmiş özel ve bağımsız bir uygulama. Polis, idare veya herhangi bir kamu kurumuyla bağlantısı yoktur.',out:'Çıkış yap',del:'Hesabımı sil',delc:'Silmek için tekrar dokun',err:'Bir hata oluştu. Tekrar dene.',net:'İnternet bağlantısı yok.',thanks:'Teşekkürler! Her şeyin kilidi açıldı.',exam:'Ücretsiz deneme sınavını zaten kullandın.',lock:'Tam sürümde',acct:'Hesap',manage:'Aboneliği yönet',none:'Satın alım bulunamadı.',badcode:'Kod yanlış veya süresi dolmuş.',wait:'Bir saniye…',remind:'Günün görevi seni bekliyor.',remindt:'Права Легко'},
zh:{title:'完整版',sub:'全部 40 套考卷、所有主题、真实条件考试、易错题和分析。',free:'免费：第 1–3 套考卷、每日挑战、词汇练习和一次模拟考试。',w1:'1 周',m1:'1 个月',m3:'3 个月',life:'永久使用',m3t:'最多人选择',lifet:'一次性付款',pm:'每月',buy:'继续',restore:'恢复购买',login:'我已有账户',email:'你的电子邮箱',send:'获取验证码',code:'6 位验证码',ok:'确认',sent:'验证码已发送，请查看邮箱（包括垃圾邮件）。',card:'银行卡支付',cards:'Mir、Visa、Mastercard、SBP',on:'完整版已开通',until:'有效期至 #',lifeon:'永久使用',close:'关闭',auto:'订阅将在每个周期结束时自动续订，除非至少提前 24 小时取消。可在 Apple 账户设置中管理或取消。',webnote:'按所选时长一次性付款，不自动续费。',terms:'使用条款',privacy:'隐私',legal:'瑞士开发的私人独立应用，与警方、行政机关或任何公共机构无关。',out:'退出登录',del:'删除我的账户',delc:'再点一次以删除',err:'出错了，请重试。',net:'没有网络连接。',thanks:'谢谢！已全部解锁。',exam:'你的免费模拟考试已经用过了。',lock:'完整版内容',acct:'账户',manage:'管理订阅',none:'未找到购买记录。',badcode:'验证码错误或已过期。',wait:'请稍候…',remind:'今天的每日挑战在等你。',remindt:'Права Легко'},
ar:{title:'النسخة الكاملة',sub:'البطاقات الأربعون كلها، وكل المواضيع، وامتحانات في ظروف حقيقية، والفخاخ والتحليل.',free:'مجانًا: البطاقات 1 إلى 3، وتحدي اليوم، والمفردات، وامتحان تجريبي واحد.',w1:'أسبوع واحد',m1:'شهر واحد',m3:'3 أشهر',life:'وصول دائم',m3t:'الأكثر اختيارًا',lifet:'دفعة واحدة',pm:'شهريًا',buy:'متابعة',restore:'استعادة المشتريات',login:'لدي حساب بالفعل',email:'بريدك الإلكتروني',send:'احصل على رمز',code:'رمز من 6 أرقام',ok:'تأكيد',sent:'تم إرسال الرمز. تحقق من بريدك (ومن مجلد الرسائل غير المرغوبة).',card:'الدفع بالبطاقة',cards:'Mir وVisa وMastercard وSBP',on:'النسخة الكاملة مفعّلة',until:'حتى #',lifeon:'وصول دائم',close:'إغلاق',auto:'يتجدد الاشتراك تلقائيًا في نهاية كل فترة ما لم يُلغَ قبل 24 ساعة على الأقل. الإدارة والإلغاء من إعدادات حساب Apple.',webnote:'دفعة واحدة للمدة المختارة، بلا تجديد تلقائي.',terms:'شروط الاستخدام',privacy:'الخصوصية',legal:'تطبيق خاص ومستقل طُوِّر في سويسرا، لا علاقة له بالشرطة أو الإدارة أو أي جهة حكومية.',out:'تسجيل الخروج',del:'حذف حسابي',delc:'اضغط مرة أخرى للحذف',err:'حدث خطأ. حاول مرة أخرى.',net:'لا يوجد اتصال بالإنترنت.',thanks:'شكرًا! تم فتح كل شيء.',exam:'لقد استخدمت امتحانك التجريبي المجاني.',lock:'ضمن النسخة الكاملة',acct:'الحساب',manage:'إدارة الاشتراك',none:'لم يتم العثور على مشتريات.',badcode:'رمز غير صحيح أو منتهي الصلاحية.',wait:'لحظة…',remind:'تحدي اليوم بانتظارك.',remindt:'Права Легко'},
kk:{title:'Толық нұсқа',sub:'Барлық 40 билет, барлық тақырып, нақты жағдайдағы емтихандар, тұзақтар және талдау.',free:'Тегін: 1–3 билеттер, күн тапсырмасы, сөздік және бір сынақ емтиханы.',w1:'1 апта',m1:'1 ай',m3:'3 ай',life:'Мәңгілік қолжетімділік',m3t:'Ең көп таңдалатын',lifet:'Бір реттік төлем',pm:'айына',buy:'Жалғастыру',restore:'Сатып алуларды қалпына келтіру',login:'Менде аккаунт бар',email:'E-mail поштаң',send:'Код алу',code:'6 таңбалы код',ok:'Растау',sent:'Код жіберілді. Поштаңды (және «Спам» қалтасын) тексер.',card:'Картамен төлеу',cards:'Мир, Visa, Mastercard, СБП',on:'Толық нұсқа қосулы',until:'# дейін',lifeon:'Мәңгілік қолжетімділік',close:'Жабу',auto:'Жазылым әр кезеңнің соңында автоматты түрде жаңарады, егер кемінде 24 сағат бұрын тоқтатылмаса. Басқару және тоқтату — Apple аккаунтының баптауларында.',webnote:'Таңдалған мерзімге бір реттік төлем, автоматты жаңартусыз.',terms:'Пайдалану шарттары',privacy:'Құпиялылық',legal:'Швейцарияда жасалған жеке, тәуелсіз қосымша. Полициямен, әкімшілікпен немесе мемлекеттік ұйымдармен байланысы жоқ.',out:'Шығу',del:'Аккаунтымды жою',delc:'Жою үшін тағы бас',err:'Қате шықты. Қайталап көр.',net:'Интернет байланысы жоқ.',thanks:'Рақмет! Бәрі ашылды.',exam:'Тегін сынақ емтиханың пайдаланылды.',lock:'Толық нұсқада',acct:'Аккаунт',manage:'Жазылымды басқару',none:'Сатып алу табылмады.',badcode:'Код қате немесе мерзімі өткен.',wait:'Бір сәт…',remind:'Күн тапсырмасы сені күтіп тұр.',remindt:'Права Легко'},
tg:{title:'Версияи пурра',sub:'Ҳамаи 40 билет, ҳамаи мавзӯъҳо, имтиҳонҳо дар шароити воқеӣ, домҳо ва таҳлил.',free:'Ройгон: билетҳои 1–3, супориши рӯз, луғат ва як имтиҳони озмоишӣ.',w1:'1 ҳафта',m1:'1 моҳ',m3:'3 моҳ',life:'Дастрасии доимӣ',m3t:'Бештар интихобшаванда',lifet:'Пардохти яккарата',pm:'дар як моҳ',buy:'Идома',restore:'Барқарор кардани харидҳо',login:'Ман аллакай аккаунт дорам',email:'E-mail-и ту',send:'Гирифтани код',code:'Коди 6-рақама',ok:'Тасдиқ',sent:'Код фиристода шуд. Почтаатро (ва папкаи «Спам»-ро) бин.',card:'Пардохт бо корт',cards:'Мир, Visa, Mastercard, СБП',on:'Версияи пурра фаъол аст',until:'то #',lifeon:'Дастрасии доимӣ',close:'Пӯшидан',auto:'Обуна дар охири ҳар давра худкор тамдид мешавад, агар ақаллан 24 соат пеш бекор карда нашавад. Идора ва бекоркунӣ — дар танзимоти аккаунти Apple.',webnote:'Пардохти яккарата барои мӯҳлати интихобшуда, бе тамдиди худкор.',terms:'Шартҳои истифода',privacy:'Махфият',legal:'Барномаи хусусӣ ва мустақил, ки дар Швейтсария сохта шудааст. Бо полиса, маъмурият ё ягон ташкилоти давлатӣ алоқа надорад.',out:'Баромадан',del:'Нест кардани аккаунт',delc:'Барои нест кардан боз пахш кун',err:'Хатогӣ рух дод. Боз кӯшиш кун.',net:'Пайвасти интернет нест.',thanks:'Ташаккур! Ҳама кушода шуд.',exam:'Имтиҳони озмоишии ройгон аллакай истифода шудааст.',lock:'Дар версияи пурра',acct:'Аккаунт',manage:'Идораи обуна',none:'Харид ёфт нашуд.',badcode:'Код нодуруст ё кӯҳна аст.',wait:'Як лаҳза…',remind:'Супориши рӯз туро интизор аст.',remindt:'Права Легко'},
ky:{title:'Толук версия',sub:'Бардык 40 билет, бардык темалар, чыныгы шарттагы сынактар, тузактар жана талдоо.',free:'Акысыз: 1–3-билеттер, күндүн тапшырмасы, сөздүк жана бир сыноо сынагы.',w1:'1 жума',m1:'1 ай',m3:'3 ай',life:'Түбөлүк жеткиликтүүлүк',m3t:'Эң көп тандалган',lifet:'Бир жолку төлөм',pm:'айына',buy:'Улантуу',restore:'Сатып алууларды калыбына келтирүү',login:'Менде аккаунт бар',email:'E-mail дарегиң',send:'Код алуу',code:'6 сандан турган код',ok:'Ырастоо',sent:'Код жөнөтүлдү. Почтаңды (жана «Спам» папкасын) текшер.',card:'Карта менен төлөө',cards:'Мир, Visa, Mastercard, СБП',on:'Толук версия иштеп жатат',until:'# чейин',lifeon:'Түбөлүк жеткиликтүүлүк',close:'Жабуу',auto:'Жазылуу ар бир мөөнөттүн аягында автоматтык түрдө узартылат, эгер жок дегенде 24 саат мурун жокко чыгарылбаса. Башкаруу жана жокко чыгаруу — Apple аккаунтунун жөндөөлөрүндө.',webnote:'Тандалган мөөнөт үчүн бир жолку төлөм, автоматтык узартуусуз.',terms:'Колдонуу шарттары',privacy:'Купуялык',legal:'Швейцарияда жасалган жеке, көз карандысыз тиркеме. Полиция, администрация же мамлекеттик мекемелер менен байланышы жок.',out:'Чыгуу',del:'Аккаунтумду өчүрүү',delc:'Өчүрүү үчүн дагы бас',err:'Ката кетти. Кайра аракет кыл.',net:'Интернет байланышы жок.',thanks:'Рахмат! Баары ачылды.',exam:'Акысыз сыноо сынагың колдонулуп бүттү.',lock:'Толук версияда',acct:'Аккаунт',manage:'Жазылууну башкаруу',none:'Сатып алуу табылган жок.',badcode:'Код туура эмес же мөөнөтү бүткөн.',wait:'Бир саамга…',remind:'Күндүн тапшырмасы сени күтүп жатат.',remindt:'Права Легко'},
uz:{title:'Toʻliq versiya',sub:'Barcha 40 ta bilet, barcha mavzular, haqiqiy sharoitdagi imtihonlar, tuzoqlar va tahlil.',free:'Bepul: 1–3-biletlar, kun vazifasi, lugʻat va bitta sinov imtihoni.',w1:'1 hafta',m1:'1 oy',m3:'3 oy',life:'Umrbod foydalanish',m3t:'Eng koʻp tanlanadi',lifet:'Bir martalik toʻlov',pm:'oyiga',buy:'Davom etish',restore:'Xaridlarni tiklash',login:'Menda akkaunt bor',email:'E-pochtang',send:'Kod olish',code:'6 xonali kod',ok:'Tasdiqlash',sent:'Kod yuborildi. Pochtangni (va «Spam» jildini) tekshir.',card:'Karta bilan toʻlash',cards:'Mir, Visa, Mastercard, SBP',on:'Toʻliq versiya faol',until:'# gacha',lifeon:'Umrbod foydalanish',close:'Yopish',auto:'Obuna har bir davr oxirida avtomatik yangilanadi, agar kamida 24 soat oldin bekor qilinmasa. Boshqarish va bekor qilish — Apple akkaunti sozlamalarida.',webnote:'Tanlangan muddat uchun bir martalik toʻlov, avtomatik yangilanishsiz.',terms:'Foydalanish shartlari',privacy:'Maxfiylik',legal:'Shveytsariyada yaratilgan xususiy, mustaqil ilova. Politsiya, maʼmuriyat yoki biror davlat tashkiloti bilan aloqasi yoʻq.',out:'Chiqish',del:'Akkauntimni oʻchirish',delc:'Oʻchirish uchun yana bos',err:'Xatolik yuz berdi. Qayta urinib koʻr.',net:'Internet aloqasi yoʻq.',thanks:'Rahmat! Hammasi ochildi.',exam:'Bepul sinov imtihoning ishlatib boʻlingan.',lock:'Toʻliq versiyada',acct:'Akkaunt',manage:'Obunani boshqarish',none:'Xarid topilmadi.',badcode:'Kod notoʻgʻri yoki muddati oʻtgan.',wait:'Bir lahza…',remind:'Kun vazifasi seni kutmoqda.',remindt:'Права Легко'}
};
const LIST=['ru','fr','en','es','it','tr','hi','zh','ar','kk','tg','ky','uz'];
function lang(){const base=/[?&]ru\b/.test(location.search)?'ru':NATIVE?devLang():'fr',k=base==='ru'&&/[?&]ru\b/.test(location.search)?'pdd-lang-ru':'pdd-lang';
  const v=ls.get(k);return T[v]?v:T[base]?base:'en'}
function devLang(){const l=(navigator.languages||[navigator.language||'ru']).map(x=>String(x).slice(0,2).toLowerCase());
  for(const x of l)if(T[x])return x;return 'ru'}
const t=(k,a)=>{const d=T[lang()]||T.en;let s=d[k]!=null?d[k]:T.en[k];return a!=null?s.replace('#',a):s};

/* ====== droits ====== */
let ENT=null;try{ENT=JSON.parse(ls.get('pdd-pro')||'null')}catch(e){}
const now=()=>Date.now();
function isPro(){if(!ENT)return false;if(ENT.life)return true;return (ENT.until||0)>now()}
function setEnt(e,why){ENT=e;ls.set('pdd-pro',JSON.stringify(e));document.body.classList.toggle('pro',isPro());if(isPro()&&why)toast(t('thanks'));listeners.forEach(f=>{try{f()}catch(x){}})}
const listeners=[];
function merge(a,b){if(!a)return b;if(!b)return a;return{life:!!(a.life||b.life),until:Math.max(a.until||0,b.until||0),src:b.src||a.src}}

/* ====== compte (serveur) ====== */
const tok=()=>ls.get('pdd-tok');
async function api(path,body,method){const r=await fetch(CFG.api+path,{method:method||(body?'POST':'GET'),headers:{'Content-Type':'application/json',...(tok()?{Authorization:'Bearer '+tok()}:{})},body:body?JSON.stringify(body):undefined});
  let j=null;try{j=await r.json()}catch(e){}if(!r.ok)throw Object.assign(new Error((j&&j.error)||'http'),{status:r.status,code:j&&j.error});return j}
async function refreshAccount(){if(!tok())return;try{const me=await api('/api/me');ls.set('pdd-email',me.email||'');
  const srv={life:!!me.life,until:me.until||0,src:'acct'};
  /* le serveur fait foi pour la partie « compte » ; les achats Apple de cet appareil restent valables */
  const dev=JSON.parse(ls.get('pdd-pro-dev')||'null');setEnt(merge(srv,dev))}catch(e){if(e.status===401){ls.del('pdd-tok')}}}

/* ====== achats Apple (cordova-plugin-purchase, dans l'appli iPhone) ====== */
let store=null,prod={};
function initIOS(){if(!IOS||!window.CdvPurchase)return;const C=CdvPurchase;store=C.store;
  store.register([{id:CFG.ios.w1,type:C.ProductType.PAID_SUBSCRIPTION,platform:C.Platform.APPLE_APPSTORE},
    {id:CFG.ios.m1,type:C.ProductType.PAID_SUBSCRIPTION,platform:C.Platform.APPLE_APPSTORE},
    {id:CFG.ios.m3,type:C.ProductType.PAID_SUBSCRIPTION,platform:C.Platform.APPLE_APPSTORE},
    {id:CFG.ios.life,type:C.ProductType.NON_CONSUMABLE,platform:C.Platform.APPLE_APPSTORE}]);
  /* le serveur vérifie chaque achat auprès d'Apple et renvoie les dates d'expiration ; il relie l'achat au compte si l'utilisateur est connecté */
  store.validator=(receipt,cb)=>{fetch(CFG.api+'/apple/verify',{method:'POST',headers:{'Content-Type':'application/json',...(tok()?{Authorization:'Bearer '+tok()}:{})},body:JSON.stringify({...receipt,txids:(store.localTransactions||[]).map(x=>x.transactionId).filter(Boolean)})})
    .then(r=>r.json()).then(j=>cb(j)).catch(()=>cb({ok:false,code:C.ErrorCode.COMMUNICATION,message:'net'}))};
  store.when().productUpdated(p=>{prod[p.id]=p;paintPrices()})
    .approved(tx=>tx.verify()).verified(r=>{r.finish();fromStore()}).finished(()=>fromStore()).receiptUpdated(()=>fromStore());
  store.initialize([C.Platform.APPLE_APPSTORE]).then(()=>fromStore()).catch(()=>{})}
function fromStore(){if(!store)return;let e={life:false,until:0,src:'apple'};
  if(store.owned(CFG.ios.life))e.life=true;
  for(const id of [CFG.ios.w1,CFG.ios.m1,CFG.ios.m3]){const v=store.verifiedPurchases&&store.verifiedPurchases.find(x=>x.id===id);
    if(v&&v.expiryDate&&!v.isExpired)e.until=Math.max(e.until,+v.expiryDate);
    else if(!v&&store.owned(id))e.until=Math.max(e.until,now()+36e5*24)}  /* hors ligne : on garde l'accès un jour, revérifié au lancement suivant */
  ls.set('pdd-pro-dev',JSON.stringify(e));setEnt(merge(e,ENT&&ENT.src==='acct'?ENT:null),busy);busy=false;paint()}
let busy=false;
async function buyIOS(plan){const p=store&&store.get(CFG.ios[plan]);if(!p){msg(t('err'));return}
  const o=p.getOffer();if(!o){msg(t('err'));return}busy=true;paint();const r=await o.order();if(r&&r.isError){busy=false;paint();if(r.code!==CdvPurchase.ErrorCode.PAYMENT_CANCELLED)msg(t('err'))}}
async function restoreIOS(){if(!store)return;busy=true;paint();try{await store.restorePurchases()}catch(e){}busy=false;fromStore();if(!isPro())msg(t('none'))}

/* ====== paiement sur le site (web uniquement) ====== */
async function payWeb(plan){if(!tok()){view='login';next=plan;paint();return}
  busy=true;paint();try{const j=await api('/api/pay',{plan,lang:lang(),back:location.href.split('#')[0]});location.href=j.url}catch(e){busy=false;msg(e.status?t('err'):t('net'));paint()}}

/* ====== examen d'essai ====== */
const examsUsed=()=>+(ls.get('pdd-free-x')||0);

/* ====== écran ====== */
let host=null,root=null,view='plans',sel='m3',next=null,note='',email=ls.get('pdd-email')||'',delArm=false;
function msg(s){note=s;paint()}
function toast(s){const d=document.createElement('div');d.className='aztoast';d.textContent=s;
  Object.assign(d.style,{position:'fixed',left:'50%',bottom:'24px',transform:'translateX(-50%)',background:'#1f8a3b',color:'#fff',padding:'12px 18px',borderRadius:'14px',font:'600 15px/1.3 system-ui,sans-serif',zIndex:99999,boxShadow:'0 8px 24px rgba(0,0,0,.35)'});
  document.body.appendChild(d);setTimeout(()=>d.remove(),3200)}
const CSS=`:host{all:initial}*{box-sizing:border-box;font-family:system-ui,-apple-system,"PT Sans",sans-serif}
.bg{position:fixed;inset:0;background:rgba(8,5,14,.72);backdrop-filter:blur(3px);z-index:99998;display:flex;align-items:flex-end;justify-content:center}
.sh{width:100%;max-width:520px;max-height:94vh;overflow:auto;background:#1A1228;color:#f3eefb;border-radius:22px 22px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -10px 40px rgba(0,0,0,.5)}
@media(min-width:600px){.bg{align-items:center}.sh{border-radius:22px}}
.hd{display:flex;align-items:center;gap:10px}.hd h2{margin:0;font-size:22px;flex:1;color:#FFC861}.x{background:none;border:0;color:#cbbfe0;font-size:26px;line-height:1;padding:6px;cursor:pointer}
p{margin:8px 0;font-size:15px;line-height:1.4}.mut{color:#bfb3d4;font-size:13px}.leg{color:#9d92b3;font-size:12px;margin-top:14px}
.pl{display:grid;gap:10px;margin:14px 0}
.o{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:#24193A;border:2px solid #3a2d55;border-radius:16px;padding:14px;color:inherit;cursor:pointer;font-size:16px}
.o.on{border-color:#FFB23E;background:#2e2045}.o b{display:block;font-size:17px}.o small{display:block;color:#c9bde0;font-size:13px;margin-top:2px}
.o .pr{margin-left:auto;text-align:right;font-weight:700;font-size:17px;white-space:nowrap}.o .pr small{font-weight:400}
.tag{display:inline-block;background:#FFB23E;color:#1A1228;font-size:11px;font-weight:700;border-radius:8px;padding:2px 7px;margin-left:6px;vertical-align:2px}
.rd{width:20px;height:20px;border-radius:50%;border:2px solid #7d6c9c;flex:none}.o.on .rd{border:6px solid #FFB23E}
.b{display:block;width:100%;border:0;border-radius:14px;padding:15px;font-size:17px;font-weight:700;cursor:pointer;background:#FFB23E;color:#1A1228;margin-top:6px}
.b[disabled]{opacity:.55}.g{background:none;color:#e6dcf7;border:1.5px solid #5a4a78;font-weight:600;font-size:15px;padding:12px}
.lk{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:10px}.lk a,.lk button{color:#bfb3d4;font-size:13px;background:none;border:0;padding:0;text-decoration:underline;cursor:pointer}
input{width:100%;font-size:17px;padding:13px;border-radius:12px;border:1.5px solid #5a4a78;background:#120c1d;color:#fff;margin:6px 0}
.nt{background:#3a1d2a;color:#ffd5df;border-radius:12px;padding:10px 12px;font-size:14px}.okb{background:#173a24;color:#c9f5d6;border-radius:12px;padding:12px;font-size:15px;font-weight:600}
[dir=rtl] .o{text-align:right}[dir=rtl] .o .pr{margin-left:0;margin-right:auto;text-align:left}`;
function open(v,reason){if(!host){host=document.createElement('div');host.id='azpro';root=host.attachShadow({mode:'open'});document.body.appendChild(host)}
  view=v||(isPro()?'acct':'plans');note=reason||'';delArm=false;host.style.display='';paint();if(IOS&&store)store.update&&store.update()}
function close(){if(host)host.style.display='none'}
function price(plan){if(IOS){const p=prod[CFG.ios[plan]];return p&&p.pricing?p.pricing.price:'…'}return CFG.rub[plan]+' ₽'}
function sub(plan){if(plan==='m3'){if(IOS){const p=prod[CFG.ios.m3];if(p&&p.pricing&&p.pricing.priceMicros){const m=p.pricing.priceMicros/3e6;try{return new Intl.NumberFormat(lang(),{style:'currency',currency:p.pricing.currency,maximumFractionDigits:m<50?2:0}).format(m)+' '+t('pm')}catch(e){}}return ''}return Math.round(CFG.rub.m3/3)+' ₽ '+t('pm')}
  if(plan==='life')return t('lifet');return ''}
function paintPrices(){if(host&&host.style.display!=='none'&&view==='plans')paint()}
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function legalLinks(){return `<div class="lk"><a href="${CFG.terms}?l=${lang()}${IOS?'&app=1':''}" target="_blank" rel="noopener">${t('terms')}</a><a href="${CFG.privacy}?l=${lang()}" target="_blank" rel="noopener">${t('privacy')}</a></div><p class="leg">${t('legal')}</p>`}
function paint(){if(!root||host.style.display==='none')return;const rtl=lang()==='ar';let h='';
  const hd=title=>`<div class="hd"><h2>${title}</h2><button class="x" data-a="close" aria-label="${t('close')}">×</button></div>`;
  if(view==='plans'){
    h=hd(t('title'))+`<p>${t('sub')}</p><p class="mut">${t('free')}</p>${note?`<p class="nt">${esc(note)}</p>`:''}
    <div class="pl">${PLANS.map(p=>`<button class="o ${sel===p?'on':''}" data-p="${p}"><span class="rd"></span><span><b>${t(p)}${p==='m3'?`<span class="tag">${t('m3t')}</span>`:''}</b><small>${sub(p)}</small></span><span class="pr">${price(p)}</span></button>`).join('')}</div>
    <button class="b" data-a="buy" ${busy?'disabled':''}>${busy?t('wait'):IOS?t('buy'):t('card')}</button>
    ${IOS?'':`<p class="mut" style="text-align:center">${t('cards')}</p>`}
    ${IOS?`<button class="b g" data-a="restore" ${busy?'disabled':''}>${t('restore')}</button>`:''}
    <button class="b g" data-a="login">${tok()?t('acct')+' · '+esc(ls.get('pdd-email')||''):t('login')}</button>
    <p class="leg">${IOS?t('auto'):t('webnote')}</p>${legalLinks()}`}
  else if(view==='login'){
    h=hd(t('login'))+`${note?`<p class="nt">${esc(note)}</p>`:''}
    <input id="em" type="email" inputmode="email" autocomplete="email" placeholder="${t('email')}" value="${esc(email)}">
    <button class="b" data-a="send" ${busy?'disabled':''}>${t('send')}</button>
    <div id="cd" style="${ls.get('pdd-code-for')===email&&email?'':'display:none'}"><p class="mut">${t('sent')}</p>
    <input id="co" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="${t('code')}"><button class="b" data-a="verify" ${busy?'disabled':''}>${t('ok')}</button></div>
    <button class="b g" data-a="plans">‹ ${t('title')}</button>${legalLinks()}`}
  else{ /* compte / état */
    h=hd(t('acct'))+`${isPro()?`<p class="okb">${t('on')} · ${ENT.life?t('lifeon'):t('until',new Date(ENT.until).toLocaleDateString(lang()))}</p>`:''}
    ${note?`<p class="nt">${esc(note)}</p>`:''}
    ${tok()?`<p>${esc(ls.get('pdd-email')||'')}</p>`:''}
    ${!isPro()||!(ENT&&ENT.life)?`<button class="b" data-a="plans">${t('title')}</button>`:''}
    ${IOS?`<button class="b g" data-a="restore">${t('restore')}</button><button class="b g" data-a="manage">${t('manage')}</button>`:''}
    ${tok()?`<button class="b g" data-a="logout">${t('out')}</button><button class="b g" data-a="delete" style="border-color:#8a3b4b;color:#ffb3c1">${delArm?t('delc'):t('del')}</button>`:`<button class="b g" data-a="login">${t('login')}</button>`}
    ${legalLinks()}`}
  root.innerHTML=`<style>${CSS}</style><div class="bg" ${rtl?'dir="rtl"':''}><div class="sh" role="dialog" aria-modal="true">${h}</div></div>`;
  const q=s=>root.querySelector(s);
  q('.bg').onclick=e=>{if(e.target===q('.bg'))close()};
  root.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{sel=b.dataset.p;paint()});
  root.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>act(b.dataset.a));
  const em=q('#em');if(em)em.oninput=()=>{email=em.value.trim()}}
async function act(a){note='';
  if(a==='close')return close();
  if(a==='plans'){view='plans';return paint()}
  if(a==='login'){view=tok()?'acct':'login';return paint()}
  if(a==='buy')return IOS?buyIOS(sel):payWeb(sel);
  if(a==='restore')return restoreIOS();
  if(a==='manage'){try{if(store&&store.manageSubscriptions)return store.manageSubscriptions()}catch(e){}location.href='https://apps.apple.com/account/subscriptions';return}
  if(a==='send'){if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){return msg(t('email'))}busy=true;paint();
    try{await api('/api/login',{email,lang:lang()});ls.set('pdd-code-for',email);busy=false;paint();const c=root.querySelector('#co');if(c)c.focus()}catch(e){busy=false;msg(e.status?t('err'):t('net'))}return}
  if(a==='verify'){const c=(root.querySelector('#co').value||'').replace(/\D/g,'');busy=true;paint();
    try{const j=await api('/api/verify',{email,code:c});ls.set('pdd-tok',j.token);ls.set('pdd-email',email);ls.del('pdd-code-for');busy=false;
      await refreshAccount();if(IOS)fromStore();
      if(next&&!isPro()){const p=next;next=null;view='plans';sel=p;paint();return payWeb(p)}
      view=isPro()?'acct':'plans';paint()}catch(e){busy=false;msg(e.status===400||e.status===401?t('badcode'):e.status?t('err'):t('net'))}return}
  if(a==='logout'){try{await api('/api/logout',{})}catch(e){}ls.del('pdd-tok');ls.del('pdd-email');
    const dev=JSON.parse(ls.get('pdd-pro-dev')||'null');ENT=null;ls.del('pdd-pro');if(dev)setEnt(dev);else listeners.forEach(f=>f());document.body.classList.toggle('pro',isPro());view='plans';return paint()}
  if(a==='delete'){if(!delArm){delArm=true;return paint()}
    try{await api('/api/account',null,'DELETE')}catch(e){if(e.status!==401)return msg(e.status?t('err'):t('net'))}
    ls.del('pdd-tok');ls.del('pdd-email');ls.del('pdd-pro');ENT=null;const dev=JSON.parse(ls.get('pdd-pro-dev')||'null');if(dev)setEnt(dev);
    document.body.classList.toggle('pro',isPro());view='plans';delArm=false;return paint()}}

/* ====== rappel quotidien (notification locale, appli iPhone) ====== */
async function scheduleReminder(){if(!NATIVE)return;const LN=Capacitor.Plugins&&Capacitor.Plugins.LocalNotifications;if(!LN)return;
  try{let p=await LN.checkPermissions();if(p.display==='prompt')p=await LN.requestPermissions();if(p.display!=='granted')return;
    await LN.cancel({notifications:[{id:701}]}).catch(()=>{});
    await LN.schedule({notifications:[{id:701,title:t('remindt'),body:t('remind'),schedule:{on:{hour:19,minute:0},allowWhileIdle:true}}]})}catch(e){}}

/* ====== retour du paiement sur le site ====== */
if(/[?&]paid=1\b/.test(location.search)&&tok()){setTimeout(()=>refreshAccount().then(()=>{if(isPro())toast(t('thanks'))}),300);
  try{history.replaceState(null,'',location.pathname+location.search.replace(/[?&]paid=1\b/,'').replace(/^&/,'?')+location.hash)}catch(e){}}

/* ====== interface publique pour index.html ====== */
window.AZPRO={cfg:CFG,native:NATIVE,ios:IOS,isPro,open,close,t,lang:devLang,
  freeTicket:n=>n<=CFG.freeTickets,
  canExam:()=>isPro()||examsUsed()<CFG.freeExams,
  useExam:()=>{if(!isPro())ls.set('pdd-free-x',examsUsed()+1)},
  onChange:f=>listeners.push(f)};
document.addEventListener('DOMContentLoaded',()=>{document.body.classList.toggle('pro',isPro())});
if(document.body)document.body.classList.toggle('pro',isPro());
const boot=()=>{initIOS();refreshAccount();if(NATIVE)setTimeout(scheduleReminder,4000)};
let booted=false;const boot1=()=>{if(booted)return;booted=true;boot()};
if(NATIVE){document.addEventListener('deviceready',boot1,false);setTimeout(boot1,3000)}else boot1();
})();
