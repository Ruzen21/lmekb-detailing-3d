/**
 * КОНФИГУРАЦИЯ СТУДИИ: LMEKB Detailing (Loud Movements, Екатеринбург)
 * Реальный прайс и сетка коэффициентов по кузовам (Седан ×1.0, Кроссовер ×1.0, Внедорожник ×1.15).
 */

export const DEFAULT_CONFIG = {
  studio: {
    name: 'LMEKB Detailing',
    subtitle: 'Loud Movements',
    shortBadge: 'LMEKB',
    tagline: 'Оклейка полиуретановой плёнкой и детейлинг в Екатеринбурге',
    city: 'Екатеринбург',
    address: 'г. Екатеринбург, ул. Машинистов, 2Ж',
    yandexMapsUrl: 'https://yandex.ru/maps/-/CPsDIUPk',
    phone: '+7 (922) 223-23-37',
    phoneHref: '+79222232337',
    workHours: 'Ежедневно с 10:00 до 22:00',
    siteUrl: 'https://lmekb.ru',
    telegramHandle: '@lm_ekb',
    telegramUrl: 'https://t.me/lm_ekb',
    ownerPin: '0000'
  },

  legal152FZ: {
    operatorName: 'Детейлинг-студия LMEKB Detailing (Loud Movements)',
    legalAddress: 'г. Екатеринбург, ул. Машинистов, 2Ж',
    contactChannel: 'Telegram @lm_ekb или по телефону +7 (922) 223-23-37',
    policyDate: '01.12.2026'
  },

  promo: {
    mode: 'bonus',
    discountPercent: 0,
    promoCode: 'LMBONUS',
    bonusLineTitle: 'Бонус студии: зоны под ручками + защита экрана мультимедиа',
    bonusValueLabel: 'В подарок (0 ₽)',
    cardBadge: 'Интерактив · Подарок студии',
    unlockedBadge: 'Бонус закреплён',
    buttonTitle: 'Отполируйте капот пальцем и заберите бонус',
    unlockedTitle: 'Капот отполирован: подарок студии добавлен к смете',
    cardDesc: 'Сотрите матовый налёт полировальным кругом до зеркала: бесплатно оклеим зоны под ручками и защитим экран мультимедиа в салоне.',
    modalTitle: 'Располируйте матовый лак до зеркала',
    modalHint: 'Проведите пальцем или зажатой мышкой по капоту. Полировальный круг уберёт паутинку рисок и закрепит за вашей записью бесплатную оклейку зон под ручками и экрана мультимедиа.'
  },

  paintColors: [
    { id: 'graphite', name: 'Графит', hex: '#262A33' },
    { id: 'sapphire', name: 'Сапфир', hex: '#1E4885' },
    { id: 'silver', name: 'Титан', hex: '#8A95A5' },
    { id: 'ruby', name: 'Рубин', hex: '#7E1B2B' }
  ],

  carClasses: [
    {
      id: 'sedan',
      name: 'Седан',
      badge: '',
      fullName: 'Седан / купе',
      examples: 'Camry, BMW 3/5, Audi A6, Porsche',
      priceMultiplier: 1.0,
      timeMultiplier: 1.0
    },
    {
      id: 'crossover',
      name: 'Кроссовер',
      badge: '',
      fullName: 'Кроссовер / паркетник',
      examples: 'Tiguan, RAV4, Q3/Q5, Monjaro, Zeekr 001',
      priceMultiplier: 1.0,
      timeMultiplier: 1.05
    },
    {
      id: 'suv',
      name: 'Внедорожник',
      badge: '+15%',
      fullName: 'Крупный внедорожник (+15%)',
      examples: 'BMW X7, Land Cruiser, Cayenne, G-Class, Li L9',
      priceMultiplier: 1.15,
      timeMultiplier: 1.18
    }
  ],

  ppfFinishes: [
    {
      id: 'gloss',
      name: 'Глянцевый полиуретан',
      shortLabel: 'Глянец',
      caption: 'Прозрачный глянец, глубокий блеск',
      onlyFullBody: false,
      riskBasePrice: 75000,
      fullBodyBasePrice: 198000
    },
    {
      id: 'matte',
      name: 'Матовый полиуретан',
      shortLabel: 'Мат (сатин)',
      caption: 'Оклеивается только весь кузов целиком',
      onlyFullBody: true,
      fullBodyBasePrice: 215000
    }
  ],

  services: [
    {
      id: 'ppf',
      name: 'Оклейка полиуретаном PPF',
      shortName: 'Полиуретан PPF',
      description: 'Защита кузова с максимальным подворотом плёнки без пузырей, срок службы более 8 лет',
      badgeText: 'Гарантия 5 лет',
      popular: true,
      mode: 'ppf_zones'
    },
    {
      id: 'windshield_ppf',
      name: 'Бронирование лобового стекла',
      shortName: 'Бронь лобового',
      description: 'Прозрачная бронеплёнка снаружи стекла от камней, сколов и затирания дворниками',
      popular: true,
      mode: 'fixed_package',
      packageBasePrice: 27000,
      packageHours: 3.0
    },
    {
      id: 'ceramic',
      name: 'Полировка кузова + керамика',
      shortName: 'Полировка + керамика',
      description: 'Полная восстановительная полировка лака и защитное керамическое покрытие кузова',
      badgeText: 'Гарантия 1 год',
      popular: true,
      mode: 'fixed_package',
      packageBasePrice: 35000,
      packageHours: 10.0
    },
    {
      id: 'interior_clean',
      name: 'Химчистка салона',
      shortName: 'Химчистка салона',
      description: 'Глубокая чистка сидений, кожи, ткани, потолка и пластика + детейлинг-мойка кузова в подарок',
      popular: true,
      mode: 'interior_package',
      packageBasePrice: 15000,
      packageHours: 10.0
    },
    {
      id: 'tinting',
      name: 'Тонирование стёкол',
      shortName: 'Тонирование стёкол',
      description: 'Задняя полусфера или атермальная плёнка по ГОСТу, любой процент в наличии',
      popular: false,
      mode: 'fixed_package',
      packageBasePrice: 6000,
      packageHours: 3.0
    },
    {
      id: 'antichrome',
      name: 'Антихром элементов кузова',
      shortName: 'Антихром',
      description: 'Оклейка или окрас хромированных молдингов, накладок и решётки в чёрный глянец',
      popular: false,
      mode: 'fixed_package',
      packageBasePrice: 12000,
      packageHours: 8.0
    },
    {
      id: 'soundproof',
      name: 'Шумоизоляция салона',
      shortName: 'Шумоизоляция',
      description: 'Многослойная вибро- и шумоизоляция дверей, пола, колёсных арок и багажника',
      popular: false,
      mode: 'fixed_package',
      packageBasePrice: 45000,
      packageHours: 18.0
    },
    {
      id: 'detail_wash',
      name: 'Детейлинг-мойка кузова',
      shortName: 'Детейлинг-мойка',
      description: 'Бережная двухфазная мойка с очисткой проёмов, дисков, арок и консервацией лака',
      popular: false,
      mode: 'fixed_package',
      packageBasePrice: 4000,
      packageHours: 2.5
    },
    {
      id: 'anti_rain',
      name: 'Антидождь на стёкла',
      shortName: 'Антидождь',
      description: 'Гидрофобный состав на лобовое и передние боковые стёкла сроком на 6–9 месяцев',
      popular: false,
      mode: 'fixed_package',
      packageBasePrice: 4000,
      packageHours: 1.5
    }
  ],

  zones: [
    { id: 'hood', name: 'Капот', basePrice: 21000, mattePrice: 23000, hours: 3.0, riskZone: true, fullBodyZone: true, exterior: true },
    { id: 'front_bumper', name: 'Передний бампер', basePrice: 22000, mattePrice: 24000, hours: 3.5, riskZone: true, fullBodyZone: true, exterior: true },
    { id: 'fenders', name: 'Передние крылья', basePrice: 20000, mattePrice: 22000, hours: 3.0, riskZone: true, fullBodyZone: true, exterior: true },
    { id: 'headlights', name: 'Фары', basePrice: 7000, mattePrice: 7000, hours: 1.0, riskZone: true, fullBodyZone: true, exterior: true },
    { id: 'mirrors', name: 'Зеркала', basePrice: 5000, mattePrice: 6000, hours: 1.0, riskZone: true, fullBodyZone: true, exterior: true },
    { id: 'doors', name: 'Двери и пороги', basePrice: 48000, mattePrice: 52000, hours: 13.0, riskZone: false, fullBodyZone: true, exterior: true },
    { id: 'rear_fenders', name: 'Задние крылья', basePrice: 28000, mattePrice: 30000, hours: 7.0, riskZone: false, fullBodyZone: true, exterior: true },
    { id: 'roof', name: 'Крыша и стойки', basePrice: 25000, mattePrice: 27000, hours: 7.0, riskZone: false, fullBodyZone: true, exterior: true },
    { id: 'rear_bumper', name: 'Задний бампер и багажник', basePrice: 22000, mattePrice: 24000, hours: 6.5, riskZone: false, fullBodyZone: true, exterior: true },
    {
      id: 'wheels',
      name: 'Диски',
      basePrice: 8000,
      mattePrice: 8000,
      hours: 2.5,
      riskZone: false,
      fullBodyZone: false,
      exterior: true,
      specialLineName: 'Термостойкая керамика колёсных дисков'
    },
    {
      id: 'interior',
      name: 'Глянец салона',
      basePrice: 8000,
      mattePrice: 8000,
      hours: 2.0,
      riskZone: false,
      fullBodyZone: false,
      exterior: false,
      specialLineName: 'Защита глянцевых консолей салона плёнкой'
    }
  ],

  extraZonePresets: [
    { id: 'sills_inner', name: 'Внутренние пороги', basePrice: 6000, mattePrice: 6000, hours: 1.5, exterior: true },
    { id: 'taillights', name: 'Задние фонари', basePrice: 6000, mattePrice: 6000, hours: 1.0, exterior: true },
    { id: 'gloss_pillars', name: 'Чёрные стойки дверей', basePrice: 5000, mattePrice: 5000, hours: 1.0, exterior: true },
    { id: 'trunk_lip', name: 'Полка погрузки багажника', basePrice: 4000, mattePrice: 4000, hours: 0.8, exterior: true },
    { id: 'panoramic_roof', name: 'Люк / панорама', basePrice: 12000, mattePrice: 12000, hours: 2.0, exterior: true }
  ],

  presets: [
    {
      id: 'risk',
      name: 'Зоны риска',
      zones: ['hood', 'front_bumper', 'fenders', 'headlights', 'mirrors']
    },
    {
      id: 'full_body',
      name: 'Весь кузов',
      zones: ['hood', 'front_bumper', 'fenders', 'headlights', 'mirrors', 'doors', 'rear_fenders', 'roof', 'rear_bumper']
    },
    {
      id: 'clear',
      name: 'Очистить',
      zones: []
    }
  ],

  bookingStatuses: [
    { id: 'new', label: 'Заявка создана', hint: 'Смета сформирована. Отправьте её мастеру в Telegram @lm_ekb для подтверждения окна' },
    { id: 'confirmed', label: 'Подтверждена', hint: 'Бокс на Машинистов, 2Ж забронирован за вашим автомобилем ко времени' },
    { id: 'in_box', label: 'Авто в работе', hint: 'Машина принята по чек-листу, выполняем мойку, подготовку и основные работы' },
    { id: 'ready', label: 'Готово к выдаче', hint: 'Финальный осмотр пройден, автомобиль ждёт вас в студии LMEKB' }
  ],

  demoBookings: [
    {
      id: 'LM-1042',
      createdAt: 'Сегодня, 11:20',
      clientPhone: '+7 (922) 148-30-19',
      carModel: 'Geely Monjaro',
      carClassId: 'crossover',
      carClassName: 'Кроссовер',
      serviceNames: ['Полиуретан PPF (глянец)'],
      zoneNames: ['Капот', 'Передний бампер', 'Передние крылья', 'Фары', 'Зеркала'],
      bonusApplied: true,
      totalPrice: 75000,
      durationText: '1–2 дня',
      preferredDate: '2026-12-19',
      comment: 'Зоны риска с максимальным подворотом',
      status: 'in_box',
      photoDataUrl: null
    },
    {
      id: 'LM-1041',
      createdAt: 'Вчера, 17:45',
      clientPhone: '+7 (912) 605-74-82',
      carModel: 'BMW X7 G07',
      carClassId: 'suv',
      carClassName: 'Внедорожник',
      serviceNames: ['Полиуретан PPF (мат)', 'Бронь лобового'],
      zoneNames: ['Весь кузов (9 зон)'],
      bonusApplied: true,
      totalPrice: 278300,
      durationText: '5–7 дней',
      preferredDate: '2026-12-21',
      comment: 'Полная оклейка в матовый сатин + бронь лобового стекла',
      status: 'confirmed',
      photoDataUrl: null
    }
  ]
};
