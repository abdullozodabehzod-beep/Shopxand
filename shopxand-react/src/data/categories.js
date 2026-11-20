// Категории магазина. Каждый блок: название и 10 позиций на трёх языках [ru, tg, en].
// cats — какие значения поля "Категория" у товара относятся к этому блоку.

export const BLOCKS = [
  {
    key: 'women', icon: 'fa-person-dress', color: '#ff5d8f', color2: '#ffb199',
    title: ['Женская одежда', 'Либоси занона', "Women's clothing"],
    cats: ['Женская одежда', 'Одежда'],
    items: [
      ['Женский спортивный костюм', 'Костюми варзишии занона', "Women's tracksuit"],
      ['Oversize худи', 'Ҳуди Oversize', 'Oversize hoodie'],
      ['Широкие джинсы', 'Ҷинсҳои васеъ', 'Wide-leg jeans'],
      ['Вязаный кардиган', 'Кардигани бофташуда', 'Knitted cardigan'],
      ['Женская зимняя куртка', 'Куртаи зимистонаи занона', "Women's winter jacket"],
      ['Базовые футболки', 'Футболкаҳои асосӣ', 'Basic T-shirts'],
      ['Платье повседневное', 'Либоси ҳаррӯза', 'Casual dress'],
      ['Леггинсы', 'Леггинс', 'Leggings'],
      ['Домашний комплект', 'Маҷмааи хонагӣ', 'Loungewear set'],
      ['Тёплый свитер', 'Свитери гарм', 'Warm sweater'],
    ],
  },
  {
    key: 'men', icon: 'fa-user-tie', color: '#3b82f6', color2: '#7dd3fc',
    title: ['Мужская одежда', 'Либоси мардона', "Men's clothing"],
    cats: ['Мужская одежда', 'Одежда'],
    items: [
      ['Мужской спортивный костюм', 'Костюми варзишии мардона', "Men's tracksuit"],
      ['Мужское худи', 'Ҳуди мардона', "Men's hoodie"],
      ['Карго-брюки', 'Шими карго', 'Cargo pants'],
      ['Мужские джоггеры', 'Ҷоггерҳои мардона', "Men's joggers"],
      ['Зимняя куртка', 'Куртаи зимистона', 'Winter jacket'],
      ['Мужские футболки', 'Футболкаҳои мардона', "Men's T-shirts"],
      ['Тёплый свитер', 'Свитери гарм', 'Warm sweater'],
      ['Мужское термобельё', 'Либоси таги гарми мардона', "Men's thermal underwear"],
      ['Повседневные рубашки', 'Куртаҳои ҳаррӯза', 'Casual shirts'],
      ['Мужские жилеты', 'Нимтанаҳои мардона', "Men's vests"],
    ],
  },
  {
    key: 'shoes', icon: 'fa-shoe-prints', color: '#f59e0b', color2: '#fde68a',
    title: ['Обувь', 'Пойафзол', 'Shoes'],
    cats: ['Обувь'],
    items: [
      ['Женские кроссовки', 'Кроссовкаҳои занона', "Women's sneakers"],
      ['Мужские кроссовки', 'Кроссовкаҳои мардона', "Men's sneakers"],
      ['Женские зимние ботинки', 'Ботинкаҳои зимистонаи занона', "Women's winter boots"],
      ['Мужские зимние ботинки', 'Ботинкаҳои зимистонаи мардона', "Men's winter boots"],
      ['Домашние тапочки', 'Шиппакҳои хонагӣ', 'House slippers'],
      ['Женские лоферы', 'Лоферҳои занона', "Women's loafers"],
      ['Спортивные сандалии', 'Сандалҳои варзишӣ', 'Sport sandals'],
      ['Детские кроссовки', 'Кроссовкаҳои кудакона', "Kids' sneakers"],
      ['Мужские сандалии', 'Сандалҳои мардона', "Men's sandals"],
      ['Тёплые домашние тапочки', 'Шиппакҳои хонагии гарм', 'Warm house slippers'],
    ],
  },
  {
    key: 'accessories', icon: 'fa-bag-shopping', color: '#a855f7', color2: '#e9d5ff',
    title: ['Аксессуары', 'Аксессуарҳо', 'Accessories'],
    cats: ['Аксессуары'],
    items: [
      ['Женская сумка через плечо', 'Сумкаи занона аз китф', "Women's shoulder bag"],
      ['Женский кошелёк', 'Ҳамёни занона', "Women's wallet"],
      ['Мужская сумка через плечо', 'Сумкаи мардона аз китф', "Men's shoulder bag"],
      ['Солнцезащитные очки', 'Айнаки офтобӣ', 'Sunglasses'],
      ['Наручные часы', 'Соати дастӣ', 'Wristwatches'],
      ['Украшения из нержавеющей стали', 'Ороишоти пӯлоди зангногир', 'Stainless steel jewelry'],
      ['Ремни', 'Камарбандҳо', 'Belts'],
      ['Женские заколки и крабики', 'Сарсӯзанакҳои занона', "Women's hair clips"],
      ['Кепки', 'Кепкаҳо', 'Caps'],
      ['Дорожные косметички', 'Косметичкаҳои сафарӣ', 'Travel cosmetic bags'],
    ],
  },
  {
    key: 'electronics', icon: 'fa-headphones', color: '#0ea5e9', color2: '#a5f3fc',
    title: ['Электроника и гаджеты', 'Электроника ва гаҷетҳо', 'Electronics & gadgets'],
    cats: ['Электроника и гаджеты', 'Электроника', 'Компьютеры'],
    items: [
      ['TWS-наушники', 'Гӯшмонакҳои TWS', 'TWS earbuds'],
      ['Power Bank 10000 mAh', 'Power Bank 10000 mAh', 'Power Bank 10000 mAh'],
      ['Смарт-часы', 'Соати ҳушманд', 'Smart watches'],
      ['Быстрая зарядка USB-C', 'Заряддиҳии зуд USB-C', 'USB-C fast charger'],
      ['Кабель Type-C', 'Кабели Type-C', 'Type-C cable'],
      ['Bluetooth-колонка', 'Динамики Bluetooth', 'Bluetooth speaker'],
      ['Беспроводная мышь', 'Муши бесим', 'Wireless mouse'],
      ['Игровая клавиатура', 'Клавиатураи бозӣ', 'Gaming keyboard'],
      ['Петличный микрофон', 'Микрофони ёқагӣ', 'Lavalier microphone'],
      ['LED-лампа для стола', 'Чароғи рӯйизии LED', 'LED desk lamp'],
    ],
  },
  {
    key: 'beauty', icon: 'fa-wand-magic-sparkles', color: '#ec4899', color2: '#fbcfe8',
    title: ['Косметика и товары красоты', 'Косметика ва молҳои зебоӣ', 'Cosmetics & beauty'],
    cats: ['Косметика и красота', 'Косметика'],
    items: [
      ['Набор кистей для макияжа', 'Маҷмааи кистҳои ороиш', 'Makeup brush set'],
      ['Электрическая плойка', 'Плойкаи барқӣ', 'Electric curling iron'],
      ['Органайзер для косметики', 'Органайзер барои косметика', 'Cosmetic organizer'],
      ['Щётка для очищения лица', 'Чӯтка барои тозакунии рӯй', 'Facial cleansing brush'],
      ['Маникюрный набор', 'Маҷмааи маникюр', 'Manicure set'],
      ['Зеркало с подсветкой', 'Оина бо равшанӣ', 'Lighted mirror'],
      ['Массажёр для кожи головы', 'Массажёри пӯсти сар', 'Scalp massager'],
      ['Электрический триммер', 'Триммери барқӣ', 'Electric trimmer'],
      ['Набор для укладки волос', 'Маҷмааи ороиши мӯй', 'Hair styling set'],
      ['Косметичка с отделениями', 'Косметичка бо қисмҳо', 'Compartment makeup bag'],
    ],
  },
  {
    key: 'kids', icon: 'fa-puzzle-piece', color: '#22c55e', color2: '#bbf7d0',
    title: ['Детские товары и игрушки', 'Молҳои кудакона ва бозичаҳо', 'Kids & toys'],
    cats: ['Детские товары и игрушки', 'Детские товары'],
    items: [
      ['Магнитный конструктор', 'Конструктори магнитӣ', 'Magnetic building set'],
      ['Развивающие деревянные игрушки', 'Бозичаҳои чӯбини рушддиҳанда', 'Educational wooden toys'],
      ['Машинка на пульте', 'Мошинак бо пульт', 'Remote control car'],
      ['Детский ночник', 'Чароғи шабонаи кудакона', "Kids' night light"],
      ['Набор для рисования', 'Маҷмааи расмкашӣ', 'Drawing set'],
      ['Детский рюкзак', 'Борхалтаи кудакона', "Kids' backpack"],
      ['Пазлы', 'Пазлҳо', 'Puzzles'],
      ['Игровой набор кухни', 'Маҷмааи бозии ошхона', 'Play kitchen set'],
      ['Детская палатка', 'Хаймаи кудакона', "Kids' tent"],
      ['Мягкие игрушки', 'Бозичаҳои нарм', 'Plush toys'],
    ],
  },
  {
    key: 'home', icon: 'fa-kitchen-set', color: '#14b8a6', color2: '#99f6e4',
    title: ['Дом и кухня', 'Хона ва ошхона', 'Home & kitchen'],
    cats: ['Дом и кухня', 'Дом и сад'],
    items: [
      ['Органайзер для кухни', 'Органайзер барои ошхона', 'Kitchen organizer'],
      ['Контейнеры для продуктов', 'Зарфҳо барои хӯрок', 'Food containers'],
      ['Складные коробки для хранения', 'Қуттиҳои васлшаванда', 'Foldable storage boxes'],
      ['Мини-измельчитель', 'Майдакунаки хурд', 'Mini chopper'],
      ['LED-подсветка шкафа', 'Равшании LED барои ҷевон', 'LED cabinet light'],
      ['Дозатор для мыла', 'Дозатори собун', 'Soap dispenser'],
      ['Органайзер для ванной', 'Органайзер барои ҳаммом', 'Bathroom organizer'],
      ['Многоразовые кухонные коврики', 'Қолинчаҳои ошхонаи дубора истифодашаванда', 'Reusable kitchen mats'],
      ['Термокружка', 'Термокружка', 'Thermos mug'],
      ['Складная сушилка для одежды', 'Хушккунаки либоси васлшаванда', 'Foldable clothes dryer'],
    ],
  },
  {
    key: 'auto', icon: 'fa-car', color: '#ef4444', color2: '#fecaca',
    title: ['Автомобильные товары', 'Молҳои автомобилӣ', 'Auto accessories'],
    cats: ['Автомобильные товары', 'Автотовары'],
    items: [
      ['Магнитный держатель телефона', 'Нигаҳдори магнитии телефон', 'Magnetic phone holder'],
      ['Органайзер между сиденьями', 'Органайзер байни нишастгоҳҳо', 'Seat gap organizer'],
      ['LED-подсветка салона', 'Равшании LED барои салон', 'Interior LED lights'],
      ['Набор щёток для чистки', 'Маҷмааи чӯткаҳо барои тозакунӣ', 'Cleaning brush set'],
      ['Органайзер в багажник', 'Органайзер барои багажник', 'Trunk organizer'],
      ['Автомобильное зарядное устройство', 'Заряддиҳии автомобилӣ', 'Car charger'],
      ['Чехол на руль', 'Рӯйпӯши рул', 'Steering wheel cover'],
      ['Автомобильный пылесос', 'Чангкашаки автомобилӣ', 'Car vacuum cleaner'],
      ['Солнцезащитная шторка', 'Пардаи офтобпаноҳ', 'Sunshade'],
      ['Автомобильный ароматизатор', 'Хушбӯкунаки автомобилӣ', 'Car air freshener'],
    ],
  },
  {
    key: 'sport', icon: 'fa-dumbbell', color: '#f97316', color2: '#fed7aa',
    title: ['Спорт и активный образ жизни', 'Варзиш ва тарзи ҳаёти фаъол', 'Sports & active lifestyle'],
    cats: ['Спорт и активный образ жизни', 'Спорт'],
    items: [
      ['Набор резинок для фитнеса', 'Маҷмааи резинкаҳои фитнес', 'Fitness resistance bands'],
      ['Коврик для йоги', 'Қолинчаи йога', 'Yoga mat'],
      ['Эспандер для кистей', 'Эспандер барои панҷа', 'Hand gripper'],
      ['Спортивная сумка', 'Сумкаи варзишӣ', 'Sports bag'],
      ['Поясная сумка для бега', 'Сумкаи камарӣ барои давидан', 'Running belt bag'],
      ['Скакалка', 'Ресмони ҷаҳиш', 'Jump rope'],
      ['Бутылка для воды', 'Шишаи об', 'Water bottle'],
      ['Спортивные перчатки', 'Дастпушакҳои варзишӣ', 'Sports gloves'],
      ['Фитнес-ролик', 'Ролики фитнес', 'Ab roller'],
      ['Спортивное полотенце', 'Дастмоли варзишӣ', 'Sports towel'],
    ],
  },
];

const LANG_INDEX = { ru: 0, tg: 1, en: 2 };

// Перевод пары [ru, tg, en] на текущий язык
export const pick = (triple, lang) => triple[LANG_INDEX[lang] ?? 0];

// Название категории товара (из базы) на текущем языке, если это категория из блоков
export const categoryLabel = (cat, lang) => {
  if (!cat) return cat;
  const block = BLOCKS.find(b => b.title[0] === cat);
  return block ? pick(block.title, lang) : cat;
};

const GENDER_WORDS = ['женск', 'мужск', 'детск'];

// Подходит ли товар под позицию списка (например, «Женские кроссовки»)
export const matchesItem = (product, ruText) => {
  const hay = ((product.name || '') + ' ' + (product.cat || '') + ' ' + (product.desc || '')).toLowerCase();
  const words = ruText.toLowerCase().replace(/[^a-zа-яё0-9\s-]/gi, ' ').split(/\s+/).filter(w => w.length >= 4);
  const stems = words
    .map(w => w.slice(0, Math.max(4, w.length - 2)))
    .filter(s => !GENDER_WORDS.some(g => s.startsWith(g)));
  const need = stems.length > 0 ? stems : words.map(w => w.slice(0, Math.max(4, w.length - 2)));
  if (need.length === 0) return false;
  return need.every(s => hay.includes(s));
};
