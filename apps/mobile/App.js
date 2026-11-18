import React, {useEffect, useRef, useState} from 'react';
import {
  AccessibilityInfo, Alert, BackHandler, Animated, Linking, Modal, Pressable,
  ScrollView, StatusBar, StyleSheet, Text, useColorScheme,
  useWindowDimensions, View,
} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {LinearGradient} from 'expo-linear-gradient';
import {Ionicons} from '@expo/vector-icons';
import MobilePartnerDirectory, {isPartnerCategory} from './MobilePartnerDirectory';
import MobileClassifiedDirectory from './MobileClassifiedDirectory';
import {REGIONS, getRegionName, isValidRegion} from './regions';

// Local photo crops come directly from the user's approved slider mockup.
// Bundling the images means the welcome screen also works offline.
const PHOTOS = [
  {id: 'cafe', source: require('./assets/onboarding/slide-1.webp')},
  {id: 'shop', source: require('./assets/onboarding/slide-2.webp')},
  {id: 'restaurant-team', source: require('./assets/onboarding/slide-3.webp')},
  {id: 'beauty', source: require('./assets/onboarding/slide-4.webp')},
  {id: 'delivery', source: require('./assets/onboarding/slide-5.webp')},
  {id: 'business', source: require('./assets/onboarding/slide-6.webp')},
];

// Administrator sign-in uses the system browser, never a WebView or local token storage.
// The server owns the session in a secure HttpOnly cookie.
const configuredWebBase = (process.env.EXPO_PUBLIC_BIR_QADAM_STAFF_URL ?? process.env.EXPO_PUBLIC_BIR_QADAM_WEB_URL ?? '').trim().replace(/\/+$/, '');
const staffPortalUrl = /^https:\/\/[^/]+$/i.test(configuredWebBase) &&
  !/\.example$/i.test(configuredWebBase.split('/')[2] || '')
  ? configuredWebBase + '/admin/login' : null;

const PALETTES = {
  sage: {name: 'Sage', accent: '#BAE622', ink: '#1F3325'},
  blue: {name: 'Blue', accent: '#B9D9F5', ink: '#18334C'},
  clay: {name: 'Clay', accent: '#F0CCB2', ink: '#51352C'},
  lilac: {name: 'Lilac', accent: '#DCD3F6', ink: '#342D56'},
};

const WORDS = {
  uz: {
    tag: 'BIR QADAM — O‘ZBEKISTON BO‘YLAB',
    slides: [
      ["Biznesingiz bir joyda", "Kafe va do‘konlaringiz mijozlarga yaqinroq."],
      ["Biznesingiz yaqinroq", "Savdo va xaridlar uchun qulay platforma."],
      ["Jamoangiz bir platformada", "Xizmatlar va buyurtmalar bir joyda."],
      ["Xizmatlar yaqinroq", "Kerakli mutaxassisni oson toping."],
      ["Buyurtmalar tezroq", "Yetkazib berish va buyurtmalar bir joyda."],
      ["O‘sish uchun barcha imkoniyatlar", "Butun O‘zbekiston bo‘ylab birgamiz."],
    ],
    next: 'Davom etish', start: 'Boshlash', skip: 'O‘tkazib yuborish',
    settings: 'Sozlamalar', language: 'Til', appearance: 'Ko‘rinish',
    selectRegion: 'Hududni tanlang', allRegions: 'Butun O‘zbekiston', regionHint: 'Xizmatlar hali sinov rejimida. Tanlangan hudud bo‘yicha takliflar keyin ulanadi.',
    color: 'Rang', mode: 'Rejim', system: 'Tizim', light: 'Yorug‘', dark: 'Tungi',
    close: 'Tayyor', preview: 'Kirish slaydlarini ko‘rish', staffPortal: 'Administrator sifatida kirish', staffPortalHint: 'Avval sayt manzilini ulang.', staffPortalError: 'Administrator sahifasini ochib bo‘lmadi.',
    homeTag: 'BIR QADAM / O‘ZBEKISTON', homeTitle: 'Hammasi bir qadamda.',
    homeSubtitle: 'Do‘konlar, kafelar va kundalik xizmatlar — barchasi bir joyda.', allPartners: 'Barcha hamkorlar',
    viewPartners: 'Hamkorlarni ko‘rish', exploreServices: 'Nimadan boshlaymiz?', browseHint: 'Kerakli yo‘nalishni tanlang', introHint: 'Butun O‘zbekiston uchun yagona platforma.',
    location: 'O‘zbekiston bo‘ylab', find: 'Xizmatni tanlang', services: 'Xizmatlar',
    coming: 'Tez orada', comingText: 'Bu xizmat hozircha mobil prototipda. Buyurtma berish keyingi bosqichda qo‘shiladi.',
    back: 'Bosh sahifa', status: 'Mobil ilova prototipi',
    categories: ['Taksi', 'Restoranlar', 'Do‘konlar', 'Yetkazish', 'Mehmonxonalar', 'Transport', 'Tibbiyot', 'Boshqa', "Barcha hamkorlar", "Sartaroshlar", "Go‘zallik", "Avtoservis", "Ustalar va xizmatlar", "Ta’lim", "Kurslar", "Repetitorlar", "Xususiy maktablar"],
    descriptions: ['Shahar bo‘ylab', 'Taom va kafe', 'Xaridlar', 'Jo‘natmalar', 'Dam olish', 'Shaharlararo', 'Yaqin yordam', 'Ko‘proq xizmat', "Tasdiqlangan hamkorlar", "Soch turmaklash", "Salonlar va parvarish", "Avtomobil xizmatlari", "Mutaxassislar", "O‘qish va rivojlanish", "Til, IT va kasb", "Fan va imtihonlar", "Maktab ta’limi"],
    tabs: ["Asosiy","E’lonlar","Yangiliklar","Profil"], educationHint: "O‘quv yo‘nalishini tanlang",
    noNews: "Yangiliklar bo‘limi hali ishga tushmagan.", profileHint: "Til, hudud va ko‘rinishni sozlang. Mijoz akkaunti hali ulanmagan.",
    openSettings: "Sozlamalarni ochish", allCategories: "Barcha xizmatlar",
  },
  ru: {
    tag: 'BIR QADAM — ПО ВСЕМУ УЗБЕКИСТАНУ',
    slides: [
      ["Ваш бизнес в одном месте", "Кафе и магазины ближе к клиентам."],
      ["Ваш бизнес рядом", "Магазины и покупки — в одном приложении."],
      ["Команда на одной платформе", "Услуги и заказы — вместе."],
      ["Услуги ближе", "Нужные специалисты рядом."],
      ["Заказы быстрее", "Доставка и заказы без лишних шагов."],
      ["Все возможности для роста", "Для бизнеса по всему Узбекистану."],
    ],
    next: 'Далее', start: 'Начать', skip: 'Пропустить',
    settings: 'Настройки', language: 'Язык', appearance: 'Оформление',
    selectRegion: 'Выберите регион', allRegions: 'Весь Узбекистан', regionHint: 'Сервисы пока в разработке. Подбор предложений по регионам подключим позже.',
    color: 'Цвет', mode: 'Режим', system: 'Система', light: 'Светлая', dark: 'Тёмная',
    close: 'Готово', preview: 'Посмотреть слайды входа', staffPortal: 'Войти как администратор', staffPortalHint: 'Сначала настройте адрес сайта.', staffPortalError: 'Не удалось открыть страницу администратора.',
    homeTag: 'BIR QADAM / УЗБЕКИСТАН', homeTitle: 'Всё рядом.\nВ одном шаге.',
    homeSubtitle: 'Магазины, кафе и повседневные услуги — в одном месте.', allPartners: 'Все партнёры',
    viewPartners: 'Найти партнёров', exploreServices: 'Что ищете сегодня?', browseHint: 'Выберите нужный раздел', introHint: 'Единая платформа для всего Узбекистана.',
    location: 'По Узбекистану', find: 'Выберите услугу', services: 'Услуги',
    coming: 'Скоро', comingText: 'В мобильном прототипе этот сервис пока недоступен. Оформление заказов добавим позже.',
    back: 'На главную', status: 'Прототип мобильного приложения',
    categories: ['Такси', 'Рестораны', 'Магазины', 'Доставка', 'Отели', 'Транспорт', 'Медицина', 'Другое', "Все партнёры", "Парикмахерские", "Красота", "Автосервисы", "Мастера и услуги", "Образование", "Курсы", "Репетиторы", "Частные школы"],
    descriptions: ['По городу', 'Еда и кафе', 'Покупки', 'Посылки', 'Отдых', 'Межгород', 'Помощь рядом', 'Все услуги', "Подтверждённые партнёры", "Стрижки и укладки", "Салоны и уход", "Автомобильные услуги", "Специалисты", "Учёба и развитие", "Языки, IT и профессии", "Школьные предметы", "Школьное образование"],
    tabs: ["Главная","Объявления","Новости","Профиль"], educationHint: "Выберите направление обучения",
    noNews: "Новости пока не запущены. Мы не показываем выдуманные публикации.", profileHint: "Настройте язык, регион и оформление. Вход клиента пока не подключён.",
    openSettings: "Открыть настройки", allCategories: "Все услуги",
  },
  en: {
    tag: 'BIR QADAM — ACROSS UZBEKISTAN',
    slides: [
      ["Your business in one place", "Bring your café or shop closer to customers."],
      ["Your business, nearby", "Shops and everyday purchases together."],
      ["One place for your team", "Services and orders in one place."],
      ["Services closer to you", "Find the professionals you need."],
      ["Faster orders", "Delivery and orders made easier."],
      ["More room to grow", "For businesses across Uzbekistan."],
    ],
    next: 'Continue', start: 'Get started', skip: 'Skip',
    settings: 'Settings', language: 'Language', appearance: 'Appearance',
    selectRegion: 'Choose a region', allRegions: 'All Uzbekistan', regionHint: 'Services are still in development. Local listings will be added later.',
    color: 'Colour', mode: 'Mode', system: 'System', light: 'Light', dark: 'Dark',
    close: 'Done', preview: 'View welcome slides', staffPortal: 'Administrator sign-in', staffPortalHint: 'Configure the website address first.', staffPortalError: 'Could not open the admin website.',
    homeTag: 'BIR QADAM / UZBEKISTAN', homeTitle: 'One step.\nEverything nearby.',
    homeSubtitle: 'Local shops, cafés and everyday services, all in one place.', allPartners: 'All partners',
    viewPartners: 'Find partners', exploreServices: 'What are you looking for?', browseHint: 'Choose a category below', introHint: 'One platform for all Uzbekistan.',
    location: 'Across Uzbekistan', find: 'Choose a service', services: 'Services',
    coming: 'Coming soon', comingText: 'This service is not yet available in the mobile prototype. Ordering will be added later.',
    back: 'Home', status: 'Mobile app prototype',
    categories: ['Taxi', 'Restaurants', 'Shops', 'Delivery', 'Hotels', 'Transport', 'Medical', 'More', "All partners", "Hairdressers", "Beauty", "Auto services", "Professionals", "Education", "Courses", "Tutors", "Private schools"],
    descriptions: ['Around town', 'Food and cafés', 'Shopping', 'Parcels', 'Places to stay', 'Between cities', 'Nearby care', 'More services', "Approved partners", "Haircuts", "Salons and care", "Car services", "Local specialists", "Learn and grow", "Languages, IT, skills", "School subjects", "School education"],
    tabs: ["Home","Classifieds","News","Profile"], educationHint: "Choose an education category",
    noNews: "News has not launched yet. No fabricated stories are shown.", profileHint: "Set your language, region and appearance. Customer sign-in is not available yet.",
    openSettings: "Open settings", allCategories: "All services",
  },
};
const ICONS=['car-outline','restaurant-outline','bag-handle-outline','cube-outline','bed-outline','bus-outline','medkit-outline','grid-outline',
 'storefront-outline','cut-outline','sparkles-outline','construct-outline','hammer-outline','school-outline','book-outline','people-outline','school-outline'];
const HOME_CATEGORIES=[0,1,2,3,9,6,12,4,11,5,13,7];
const ALL_CATEGORIES=[0,1,2,3,9,10,6,11,12,4,5,13,8];
const EDUCATION_CHILDREN=[14,15,16];
const NAV_TABS=[['home','home-outline'],['ads','megaphone-outline'],['news','newspaper-outline'],['profile','person-outline']];
const PREF_KEYS = ['bq.mobile.language', 'bq.mobile.palette', 'bq.mobile.mode', 'bq.mobile.introDone.v2', 'bq.mobile.region'];

function Label({children, style, ...props}) {
  return <Text style={style} {...props}>{children}</Text>;
}

export default function App() {
  return <SafeAreaProvider><CustomerApp /></SafeAreaProvider>;
}

function CustomerApp() {
  const scheme = useColorScheme();
  const {width, height} = useWindowDimensions();
  const [ready, setReady] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [lang, setLang] = useState('uz');
  const [palette, setPalette] = useState('sage');
  const [mode, setMode] = useState('system');
  const [slide, setSlide] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [regionPickerOpen, setRegionPickerOpen] = useState(false);
  const [regionId, setRegionId] = useState('all');
  const [screen, setScreen] = useState(null);
  const [tab,setTab]=useState('home');
  const [expandedServices,setExpandedServices]=useState(false);
  const [broken, setBroken] = useState({});
  const [reduceMotion, setReduceMotion] = useState(false);
  const swipeX = useRef(0);
  const fade = useRef(new Animated.Value(1)).current;
  const copy = WORDS[lang];
  const brand = PALETTES[palette];
  const isDark = mode === 'dark' || (mode === 'system' && scheme === 'dark');
  const bg = isDark ? '#141A18' : '#F6F7F3';
  const surface = isDark ? '#232D29' : '#FFFFFF';
  const foreground = isDark ? '#F5F7F1' : '#1F2925';
  const secondary = isDark ? '#BAC5BE' : '#69746E';
  const compact = width < 375;
  const tablet = width >= 700;
  const shortScreen = height < 650;

  useEffect(() => {
    let active = true;
    AsyncStorage.multiGet(PREF_KEYS).then(entries => {
      if (!active) return;
      const prefs = Object.fromEntries(entries);
      if (WORDS[prefs[PREF_KEYS[0]]]) setLang(prefs[PREF_KEYS[0]]);
      if (PALETTES[prefs[PREF_KEYS[1]]]) setPalette(prefs[PREF_KEYS[1]]);
      if (['system', 'light', 'dark'].includes(prefs[PREF_KEYS[2]])) setMode(prefs[PREF_KEYS[2]]);
      setIntroDone(prefs[PREF_KEYS[3]] === 'yes');
      if (isValidRegion(prefs[PREF_KEYS[4]])) setRegionId(prefs[PREF_KEYS[4]]);
    }).catch(err => console.warn('BIR QADAM preferences:', err)).finally(() => {
      if (active) setReady(true);
    });
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (active) setReduceMotion(Boolean(value));
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!ready || introDone || settingsOpen) return;
    const timer = setInterval(() => setSlide(old => (old + 1) % PHOTOS.length), 5400);
    return () => clearInterval(timer);
  }, [ready, introDone, settingsOpen]);

  useEffect(() => {
    if (reduceMotion) {
      fade.setValue(1);
      return;
    }
    fade.setValue(0);
    const animation = Animated.timing(fade, {toValue: 1, duration: 450, useNativeDriver: true});
    animation.start();
    return () => animation.stop();
  }, [slide, reduceMotion, fade]);

  const selectedRegionName = getRegionName(regionId, lang, copy.allRegions);
  const selectRegion = id => {
    savePref(PREF_KEYS[4], id, setRegionId);
    setRegionPickerOpen(false);
  };
  const savePref = (key, value, setter) => {
    setter(value);
    AsyncStorage.setItem(key, value).catch(err => console.warn('Could not save preference:', err));
  };
  const finishIntro = () => {
    setIntroDone(true);
    AsyncStorage.setItem(PREF_KEYS[3], 'yes').catch(err => console.warn('Could not save intro:', err));
  };
  const goSlide = direction => setSlide(old => (old + direction + PHOTOS.length) % PHOTOS.length);
  const showIntro = () => {
    setSettingsOpen(false);
    setScreen(null);
    setTab('home');
    setSlide(0);
    setIntroDone(false);
  };

  const showCategory=index=>{
    if(index===7){setScreen(null);setTab('home');setExpandedServices(previous=>!previous);return;}
    setScreen(index);setTab('home');
  };
  const switchTab=next=>{setScreen(null);setTab(next);};
  const categoryGrid=indices=><View style={s.categories}>{indices.map(index=>
    <Pressable key={index} accessibilityRole="button" onPress={()=>showCategory(index)}
      style={[s.category,{backgroundColor:surface,width:tablet?'31.8%':compact?'48.3%':'48.6%'}]}>
      <View style={[s.categoryIconWrap,{backgroundColor:isDark?'#344038':'#F0F3EB'}]}>
        <Ionicons name={ICONS[index]||'grid-outline'} size={23} color={foreground}/>
      </View>
      <View style={s.categoryFooter}>
        <Label numberOfLines={2} style={[s.categoryName,{color:foreground}]}>{copy.categories[index]}</Label>
        <Ionicons name="arrow-up-forward" size={15} color={secondary}/>
      </View>
      <Label numberOfLines={2} style={[s.categoryDesc,{color:secondary}]}>{copy.descriptions[index]}</Label>
    </Pressable>)}</View>;
  const openStaffPortal = () => {
    if (!staffPortalUrl) return;
    setSettingsOpen(false);
    Linking.openURL(staffPortalUrl).catch(() => Alert.alert(copy.staffPortalError));
  };

  const settingsSheet = (
    <Modal visible={settingsOpen} transparent animationType="fade" onRequestClose={() => setSettingsOpen(false)}>
      <View style={s.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setSettingsOpen(false)} accessibilityLabel={copy.close} />
        <View style={[s.modalSheet, {backgroundColor: surface, maxWidth: 500, width: '100%', maxHeight: Math.round(height * 0.88)}]}>
          <View style={s.modalHeader}>
            <Label style={[s.modalTitle, {color: foreground}]}>{copy.settings}</Label>
            <Pressable onPress={() => setSettingsOpen(false)} style={[s.xButton, {backgroundColor: bg}]} accessibilityRole="button" accessibilityLabel={copy.close}>
              <Label style={[s.xText, {color: foreground}]}>×</Label>
            </Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} style={s.settingsScroll} contentContainerStyle={s.settingsScrollInner}>
          <Label style={[s.prefTitle, {color: secondary}]}>{copy.language}</Label>
          <View style={s.options}>
            {['uz', 'ru', 'en'].map(code =>
              <Pressable key={code} onPress={() => savePref(PREF_KEYS[0], code, setLang)} style={[s.option, {backgroundColor: lang === code ? brand.accent : bg}]} accessibilityRole="button" accessibilityState={{selected: lang === code}}>
                <Label style={[s.optionText, {color: lang === code ? brand.ink : foreground}]}>{code.toUpperCase()}</Label>
              </Pressable>
            )}
          </View>
          <Label style={[s.prefTitle, {color: secondary}]}>{copy.color}</Label>
          <View style={s.options}>
            {Object.entries(PALETTES).map(([key, item]) =>
              <Pressable key={key} onPress={() => savePref(PREF_KEYS[1], key, setPalette)} style={[s.colorChip, {borderColor: palette === key ? foreground : 'transparent', backgroundColor: bg}]} accessibilityRole="button" accessibilityLabel={item.name} accessibilityState={{selected: palette === key}}>
                <View style={[s.colorDot, {backgroundColor: item.accent}]} />
                <Label style={[s.colorName, {color: foreground}]}>{item.name}</Label>
              </Pressable>
            )}
          </View>
          <Label style={[s.prefTitle, {color: secondary}]}>{copy.mode}</Label>
          <View style={s.options}>
            {['system', 'light', 'dark'].map(key =>
              <Pressable key={key} onPress={() => savePref(PREF_KEYS[2], key, setMode)} style={[s.option, {backgroundColor: mode === key ? brand.accent : bg}]} accessibilityRole="button" accessibilityState={{selected: mode === key}}>
                <Label style={[s.optionText, {color: mode === key ? brand.ink : foreground}]}>{copy[key]}</Label>
              </Pressable>
            )}
          </View>
          {introDone && (
            <Pressable style={s.replay} onPress={showIntro} accessibilityRole="button">
              <Label style={[s.replayText, {color: foreground}]}>↺  {copy.preview}</Label>
            </Pressable>
          )}
          <Pressable onPress={openStaffPortal} accessibilityRole="button" disabled={!staffPortalUrl}
            accessibilityState={{disabled: !staffPortalUrl}}
            style={[s.staffPortal, {backgroundColor: bg, opacity: staffPortalUrl ? 1 : 0.6}]}>
            <Ionicons name="shield-checkmark-outline" size={21} color={foreground}/>
            <View style={{flex: 1}}>
              <Label style={[s.staffPortalTitle, {color: foreground}]}>{copy.staffPortal}</Label>
              {!staffPortalUrl && <Label style={[s.staffPortalHint, {color: secondary}]}>{copy.staffPortalHint}</Label>}
            </View>
            <Ionicons name="open-outline" size={18} color={secondary}/>
          </Pressable>
          </ScrollView>
          <Pressable onPress={() => setSettingsOpen(false)} accessibilityRole="button" style={[s.doneButton, {backgroundColor: brand.accent}]}>
            <Label style={[s.doneText, {color: brand.ink}]}>{copy.close}</Label>
          </Pressable>
        </View>
      </View>
    </Modal>
  );

  const regionSheet = (
    <Modal visible={regionPickerOpen} transparent animationType="slide" onRequestClose={() => setRegionPickerOpen(false)}>
      <View style={s.modalBackdrop}>
        <Pressable accessibilityRole="button" accessibilityLabel={copy.close} style={StyleSheet.absoluteFill} onPress={() => setRegionPickerOpen(false)} />
        <View style={[s.modalSheet, s.regionSheet, {backgroundColor: surface, maxWidth: 500, width: '100%', maxHeight: Math.round(height * 0.8)}]}>
          <View style={s.modalHeader}>
            <Label style={[s.modalTitle, {color: foreground}]}>{copy.selectRegion}</Label>
            <Pressable style={[s.xButton, {backgroundColor: bg}]} onPress={() => setRegionPickerOpen(false)} accessibilityRole="button" accessibilityLabel={copy.close}>
              <Label style={[s.xText, {color: foreground}]}>×</Label>
            </Pressable>
          </View>
          <Label style={[s.regionHint, {color: secondary}]}>{copy.regionHint}</Label>
          <ScrollView showsVerticalScrollIndicator={false} style={s.regionList} contentContainerStyle={s.regionListInner}>
            {[{id: 'all'}, ...REGIONS].map(item => {
              const active = regionId === item.id;
              const title = getRegionName(item.id, lang, copy.allRegions);
              return <Pressable key={item.id} onPress={() => selectRegion(item.id)} accessibilityRole="button" accessibilityState={{selected: active}} style={[s.regionRow, {backgroundColor: active ? brand.accent : bg}]}>
                <Label style={[s.regionRowText, {color: active ? brand.ink : foreground}]}>{title}</Label>
                {active && <Label style={[s.regionCheck, {color: brand.ink}]}>✓</Label>}
              </Pressable>;
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  useEffect(()=>{
    const sub=BackHandler.addEventListener('hardwareBackPress',()=>{
      if (!introDone) return false;
      if (screen!==null) {setScreen(screen>=14&&screen<=16?13:null);return true;}
      if (tab!=='home') {setTab('home');return true;}
      return false;
    });
    return ()=>sub.remove();
  },[screen,tab,introDone]);

  if (!ready) return <View style={[s.root, {backgroundColor: bg}]} />;

  if (!introDone) {
    return (
      <View style={[s.root, {backgroundColor: brand.ink}]} onTouchStart={event => { swipeX.current = event.nativeEvent.pageX; }} onTouchEnd={event => {
        if (settingsOpen) return;
        const delta = event.nativeEvent.pageX - swipeX.current;
        if (Math.abs(delta) > 55) goSlide(delta < 0 ? 1 : -1);
      }}>
        <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
        {!broken[PHOTOS[slide].id] && (
          <Animated.Image key={PHOTOS[slide].id} source={PHOTOS[slide].source} resizeMode="cover" onError={() => setBroken(old => ({...old, [PHOTOS[slide].id]: true}))} style={[StyleSheet.absoluteFillObject, {width, height, opacity: fade}]} />
        )}
        <LinearGradient pointerEvents="none" colors={['rgba(8,18,14,0.07)', 'rgba(8,18,14,0.14)', 'rgba(6,12,10,0.90)']} locations={[0, 0.43, 1]} style={StyleSheet.absoluteFillObject} />
        <SafeAreaView style={s.introSafe}>
          <View style={[s.introTop, {paddingTop: shortScreen ? 6 : 20, paddingHorizontal: tablet ? 40 : 25}]}>
            <View style={s.introLogo}>
              <Label style={s.logoWhite}>BIR QADAM</Label>
              <View style={[s.logoDot, {backgroundColor: brand.accent}]} />
            </View>
            <Pressable onPress={() => setSettingsOpen(true)} style={s.introSettings} accessibilityRole="button" accessibilityLabel={copy.settings}>
              <Label style={s.introSettingsText}>{lang.toUpperCase()}  ·  ⚙</Label>
            </Pressable>
          </View>
          <View style={{flex: 1}} />
          <View style={[s.introBottom, {paddingHorizontal: tablet ? 48 : compact ? 22 : 30, paddingTop: shortScreen ? 6 : 63, paddingBottom: shortScreen ? 6 : 17}]}>
            <View style={{maxWidth: 540, width: '100%', alignSelf: 'center'}}>
              <Label style={[s.introTag, {color: brand.accent, marginBottom: shortScreen ? 6 : 15}]}>{copy.tag}</Label>
              <Label style={[s.introHeading, {fontSize: shortScreen ? 24 : copy.slides[slide][0].length > 28 ? (compact ? 28 : 32) : (compact ? 35 : Math.min(42, width * 0.108)), lineHeight: shortScreen ? 29 : 47, marginBottom: shortScreen ? 5 : 13}]}>{copy.slides[slide][0]}</Label>
              <Label style={[s.introDescription, {fontSize: shortScreen ? 12 : 15, lineHeight: shortScreen ? 16 : 23, minHeight: shortScreen ? 0 : 48}]}>{copy.slides[slide][1]}</Label>
              <View style={[s.progress, {marginTop: shortScreen ? 11 : 26, marginBottom: shortScreen ? 10 : 22}]} accessibilityLabel={(slide + 1) + ' / ' + PHOTOS.length}>
                {PHOTOS.map((item, index) => (
                  <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={(index + 1) + ' / ' + PHOTOS.length} onPress={() => setSlide(index)} style={[s.progressBar, {backgroundColor: index === slide ? brand.accent : 'rgba(255,255,255,0.42)'}]} />
                ))}
              </View>
              <Pressable accessibilityRole="button" onPress={() => slide === PHOTOS.length - 1 ? finishIntro() : goSlide(1)} style={[s.introButton, {backgroundColor: brand.accent, height: shortScreen ? 43 : 56}]}>
                <Label style={[s.introButtonText, {color: brand.ink}]}>{slide === PHOTOS.length - 1 ? copy.start : copy.next}</Label>
                <Label style={[s.introArrow, {color: brand.ink}]}>→</Label>
              </Pressable>
              <View style={[s.footRow, {minHeight: shortScreen ? 31 : 45}]}>
                <Pressable accessibilityRole="button" onPress={finishIntro} hitSlop={12}>
                  <Label style={s.skip}>{copy.skip}</Label>
                </Pressable>
                <Label style={s.credit} numberOfLines={1}>BIR QADAM</Label>
              </View>
            </View>
          </View>
        </SafeAreaView>
        {settingsSheet}
      </View>
    );
  }

  return (
    <SafeAreaView style={[s.root, {backgroundColor: bg}]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={bg} />
      <ScrollView key={tab+'-'+(screen??'list')} contentContainerStyle={[s.homeScroll, {minHeight: height * 0.86, paddingHorizontal: tablet ? 40 : 20}]} showsVerticalScrollIndicator={false}>
        <View style={[s.homeWrap, {maxWidth: tablet ? 880 : 600}]}>
          <View style={s.homeTop}>
            <View>
              <Label style={[s.homeBrand, {color: foreground}]}>BIR QADAM</Label>
              <Pressable onPress={() => setRegionPickerOpen(true)} accessibilityRole="button" accessibilityLabel={copy.selectRegion} style={s.homeLocationButton}>
                <Ionicons name="location-outline" size={15} color={secondary}/>
              <Label style={[s.homeLocation, {color: secondary}]} numberOfLines={2}>{selectedRegionName}</Label>
              <Ionicons name="chevron-down" size={14} color={secondary}/>
              </Pressable>
            </View>
            <Pressable onPress={() => setSettingsOpen(true)} accessibilityRole="button" accessibilityLabel={copy.settings} style={[s.homeSettings, {backgroundColor: surface}]}>
              <Ionicons name="options-outline" size={22} color={foreground}/>
            </Pressable>
          </View>
          {screen !== null ? (
            <>
              <Pressable onPress={() => setScreen(screen>=14&&screen<=16?13:null)} accessibilityRole="button" style={s.backButton}>
                <Ionicons name="arrow-back" size={19} color={secondary}/>
                <Label style={[s.backText, {color: secondary}]}>{copy.back}</Label>
              </Pressable>
              <View style={s.categoryHeader}>
                <View style={[s.categoryHeaderSymbol, {backgroundColor: brand.accent}]}>
                  <Ionicons name={ICONS[screen] || 'grid-outline'} size={24} color={brand.ink}/>
                </View>
                <View style={{flex: 1}}>
                  <Label style={[s.categoryPageTitle, {color: foreground}]}>{screen === 8 ? copy.allPartners : copy.categories[screen]}</Label>
                  <Label style={[s.categoryPageSubtitle, {color: secondary}]}>{screen === 8 ? copy.browseHint : copy.descriptions[screen]}</Label>
                </View>
              </View>
              {screen===0&&staffPortalUrl ? <Pressable accessibilityRole="button" onPress={()=>Linking.openURL(configuredWebBase+'/services/transport').catch(()=>Alert.alert(copy.staffPortalError))} style={[s.educationRow,{backgroundColor:surface}]}><Ionicons name="car-outline" size={24} color={foreground}/><Label style={[s.categoryName,{color:foreground}]}>{{uz:'Taksi xizmatini ochish',ru:'Открыть сервис такси',en:'Open taxi service'}[lang]}</Label></Pressable> : screen===13 ? <View style={s.educationChildren}>
                <Label style={[s.sectionSubtitle,{color:secondary}]}>{copy.educationHint}</Label>
                {EDUCATION_CHILDREN.map(index=><Pressable key={index} accessibilityRole="button"
                  onPress={()=>showCategory(index)} style={[s.educationRow,{backgroundColor:surface}]}>
                  <View style={[s.educationIcon,{backgroundColor:bg}]}><Ionicons name={ICONS[index]} size={23} color={foreground}/></View>
                  <View style={{flex:1}}>
                    <Label style={[s.categoryName,{color:foreground}]}>{copy.categories[index]}</Label>
                    <Label style={[s.categoryDesc,{color:secondary}]}>{copy.descriptions[index]}</Label>
                  </View>
                  <Ionicons name="chevron-forward" size={19} color={secondary}/>
                </Pressable>)}
              </View> : isPartnerCategory(screen) ?
                <MobilePartnerDirectory key={screen + '-' + regionId} categoryIndex={screen} locale={lang}
                  regionId={regionId} theme={{text: foreground, muted: secondary, card: surface, soft: bg, accent: brand.accent, ink: brand.ink}} /> :
                <View style={[s.noticeCard, {backgroundColor: surface}]}>
                  <Ionicons name="time-outline" size={27} color={secondary}/>
                  <Label style={[s.noticeHeading, {color: foreground}]}>{copy.coming}</Label>
                  <Label style={[s.noticeText, {color: secondary}]}>{copy.comingText}</Label>
                </View>}
            </>
          ) : tab==='ads' ? <MobileClassifiedDirectory locale={lang}
                theme={{text:foreground,muted:secondary,card:surface,soft:bg,accent:brand.accent,ink:brand.ink}}/> :
          tab==='news' ? <View style={s.tabInfoWrap}>
                <Ionicons name="newspaper-outline" size={34} color={secondary}/>
                <Label style={[s.sectionTitle,{color:foreground}]}>{copy.tabs[2]}</Label>
                <Label style={[s.noticeText,{color:secondary}]}>{copy.noNews}</Label>
          </View> :
          tab==='profile' ? <View style={s.tabInfoWrap}>
                <Ionicons name="person-circle-outline" size={34} color={secondary}/>
                <Label style={[s.sectionTitle,{color:foreground}]}>{copy.tabs[3]}</Label>
                <Label style={[s.noticeText,{color:secondary}]}>{copy.profileHint}</Label>
                <Pressable accessibilityRole="button" onPress={()=>setRegionPickerOpen(true)} style={[s.profileRow,{backgroundColor:surface}]}>
                  <Ionicons name="location-outline" size={20} color={foreground}/>
                  <Label style={[s.backText,{color:foreground,flex:1}]}>{selectedRegionName}</Label>
                  <Ionicons name="chevron-forward" size={17} color={secondary}/>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={()=>setSettingsOpen(true)} style={[s.profileRow,{backgroundColor:surface}]}>
                  <Ionicons name="options-outline" size={20} color={foreground}/>
                  <Label style={[s.backText,{color:foreground,flex:1}]}>{copy.openSettings}</Label>
                  <Ionicons name="chevron-forward" size={17} color={secondary}/>
                </Pressable>
          </View> :
          (
            <>
              <View style={s.heroSection}>
                <View style={[s.heroAccent, {backgroundColor: brand.accent}]} />
                <Label style={[s.homeEyebrow, {color: secondary}]}>{copy.homeTag}</Label>
                <Label style={[s.homeHeading, {color: foreground, fontSize: compact ? 33 : 39}]}>{copy.homeTitle}</Label>
                <Label style={[s.homeSubtitle, {color: secondary}]}>{copy.homeSubtitle}</Label>
                <Pressable onPress={() => showCategory(8)} accessibilityRole="button"
                  style={[s.heroButton, {backgroundColor: brand.accent}]}>
                  <Label style={[s.heroButtonLabel, {color: brand.ink}]}>{copy.viewPartners}</Label>
                  <Ionicons name="arrow-forward" size={20} color={brand.ink} />
                </Pressable>
              </View>
              <View style={s.sectionHead}>
                <View>
                  <Label style={[s.sectionTitle, {color: foreground}]}>{copy.exploreServices}</Label>
                  <Label style={[s.sectionSubtitle, {color: secondary}]}>{copy.browseHint}</Label>
                </View>
              </View>
              {categoryGrid(HOME_CATEGORIES)}
              {expandedServices&&<View style={{marginTop:18}}>
                <Label style={[s.sectionTitle,{color:foreground}]}>{copy.allCategories}</Label>
                {categoryGrid(ALL_CATEGORIES.filter(index=>!HOME_CATEGORIES.includes(index)))}
              </View>}
              <View style={[s.homeBanner, {backgroundColor: surface}]}>
                <View style={[s.bannerMarker, {backgroundColor: brand.accent}]} />
                <Label style={[s.bannerBrand, {color: secondary}]}>BIR QADAM</Label>
                <Label style={[s.bannerBody, {color: foreground}]}>{copy.introHint}</Label>
              </View>
              <Label style={[s.homeFootnote, {color: secondary}]}>{copy.status}</Label>
            </>
          )}
        </View>
      </ScrollView>
      <View style={[s.tabbar,{backgroundColor:surface,borderTopColor:isDark?'#3A4540':'#E6EAE4'}]}>
        {NAV_TABS.map(([id,icon],index)=>{
          const active=(screen!==null?'home':tab)===id;
          return <Pressable key={id} accessibilityRole="button" accessibilityLabel={copy.tabs[index]}
            accessibilityState={{selected:active}} onPress={()=>switchTab(id)} style={s.tabbarButton}>
            <View style={[s.tabbarIcon,{backgroundColor:active?brand.accent:'transparent'}]}>
              <Ionicons name={icon} size={21} color={active?brand.ink:secondary}/>
            </View>
            <Label numberOfLines={1} style={[s.tabbarLabel,{color:active?foreground:secondary}]}>{copy.tabs[index]}</Label>
          </Pressable>;
        })}
      </View>
      {settingsSheet}
      {regionSheet}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: {flex: 1},
  introSafe: {flex: 1},
  introTop: {paddingHorizontal: 25, paddingTop: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  introLogo: {flexDirection: 'row', alignItems: 'center'},
  logoWhite: {fontSize: 17, fontWeight: '900', letterSpacing: 2.1, color: '#FFF'},
  logoDot: {height: 7, width: 7, borderRadius: 5, marginLeft: 6, marginTop: -11},
  introSettings: {backgroundColor: 'rgba(10,20,18,0.36)', borderColor: 'rgba(255,255,255,0.28)', borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9},
  introSettingsText: {color: '#FFF', fontWeight: '700', fontSize: 12, letterSpacing: 0.5},
  introBottom: {paddingTop: 63, paddingBottom: 17, overflow: 'hidden'},
  introTag: {fontSize: 10, fontWeight: '800', letterSpacing: 1.6, marginBottom: 15},
  introHeading: {fontWeight: '800', color: '#FFF', letterSpacing: -1.1, lineHeight: 47, marginBottom: 13},
  introDescription: {fontSize: 15, lineHeight: 23, color: '#E4EAE6', maxWidth: 410, minHeight: 48},
  progress: {flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 26, marginBottom: 22},
  progressBar: {width: 7, height: 7, borderRadius: 4},
  introButton: {height: 56, borderRadius: 16, paddingHorizontal: 21, justifyContent: 'space-between', alignItems: 'center', flexDirection: 'row'},
  introButtonText: {fontSize: 16, fontWeight: '800'},
  introArrow: {fontSize: 26, fontWeight: '400'},
  footRow: {minHeight: 45, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8},
  skip: {color: '#F0F3F0', fontWeight: '700', fontSize: 13},
  credit: {color: '#ACB7B0', fontSize: 10, flexShrink: 1},
  modalBackdrop: {flex: 1, backgroundColor: 'rgba(0,0,0,0.57)', justifyContent: 'flex-end', alignItems: 'center'},
  modalSheet: {borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 24, paddingTop: 24, paddingBottom: 32},
  modalHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10},
  modalTitle: {fontSize: 23, fontWeight: '800'},
  xButton: {height: 34, width: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 18},
  xText: {fontSize: 24, lineHeight: 27},
  prefTitle: {fontSize: 11, fontWeight: '800', letterSpacing: 1, marginTop: 22, marginBottom: 11, textTransform: 'uppercase'},
  options: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  option: {minHeight: 42, borderRadius: 12, paddingHorizontal: 17, justifyContent: 'center', alignItems: 'center'},
  optionText: {fontSize: 13, fontWeight: '700'},
  colorChip: {minHeight: 43, borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 7},
  colorDot: {height: 15, width: 15, borderRadius: 8},
  colorName: {fontSize: 12, fontWeight: '600'},
  settingsScroll: {flexGrow: 0},
  settingsScrollInner: {paddingBottom: 6},
  staffPortal: {borderRadius: 14, paddingHorizontal: 14, paddingVertical: 14, marginTop: 19, flexDirection: 'row', alignItems: 'center', gap: 12},
  staffPortalTitle: {fontSize: 13, fontWeight: '700'},
  staffPortalHint: {fontSize: 11, marginTop: 4},
  replay: {marginTop: 24, paddingVertical: 8},
  replayText: {fontSize: 13, fontWeight: '600'},
  doneButton: {height: 50, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginTop: 22},
  doneText: {fontSize: 15, fontWeight: '800'},
  homeScroll: {paddingHorizontal: 20, paddingTop: 19, paddingBottom: 35},
  homeWrap: {width: '100%', alignSelf: 'center'},
  homeTop: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  homeBrand: {fontSize: 17, fontWeight: '900', letterSpacing: 1.6},
  homeLocation: {fontSize: 12, fontWeight: '600'},
  homeLocationButton: {marginTop: 9, minHeight: 30, maxWidth: 260, paddingVertical: 3, flexDirection: 'row', alignItems: 'center', gap: 5},
  homeSettings: {height: 42, width: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center'},
  homeSettingsGlyph: {fontSize: 22},
  regionSheet: {paddingBottom: 22},
  regionHint: {fontSize: 12, lineHeight: 19, paddingRight: 10, marginTop: 4, marginBottom: 10},
  regionList: {flexGrow: 0},
  regionListInner: {paddingBottom: 4},
  regionRow: {borderRadius: 12, paddingHorizontal: 15, minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, gap: 10},
  regionRowText: {fontSize: 14, fontWeight: '600', flexShrink: 1},
  regionCheck: {fontWeight: '800', fontSize: 17},
  heroSection: {marginTop: 34, marginBottom: 12},
  heroAccent: {height: 7, width: 43, borderRadius: 6, marginBottom: 19},
  homeSubtitle: {fontSize: 15, lineHeight: 23, maxWidth: 380, marginTop: 16},
  heroButton: {height: 54, borderRadius: 16, paddingHorizontal: 19, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24},
  heroButtonLabel: {fontSize: 15, fontWeight: '800'},
  categoryHeader: {flexDirection: 'row', gap: 13, alignItems: 'center', marginBottom: 20},
  categoryHeaderSymbol: {height: 54, width: 54, borderRadius: 17, justifyContent: 'center', alignItems: 'center'},
  categoryPageTitle: {fontSize: 23, fontWeight: '800', letterSpacing: -0.5},
  categoryPageSubtitle: {fontSize: 12, marginTop: 5},
  homeEyebrow: {fontSize: 10, fontWeight: '800', letterSpacing: 1.6, marginBottom: 12},
  homeHeading: {fontSize: 39, fontWeight: '800', lineHeight: 45, letterSpacing: -1.5},
  searchCard: {height: 56, borderRadius: 16, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18},
  searchGlyph: {fontSize: 28, marginRight: 13},
  searchText: {fontSize: 14, fontWeight: '500'},
  sectionHead: {marginTop: 34, marginBottom: 19, flexDirection: 'row', alignItems: 'center', gap: 9},
  sectionSubtitle: {fontSize: 12, marginTop: 5},
  sectionTitle: {fontSize: 21, fontWeight: '800'},
  sectionMark: {height: 8, width: 8, borderRadius: 4},
  categories: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12},
  category: {borderRadius: 20, padding: 15, minHeight: 145, justifyContent: 'space-between'},
  categoryFooter: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, gap: 4},
  categoryIconWrap: {height: 42, width: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center'},
  categoryIcon: {fontSize: 21},
  categoryName: {fontSize: 15, fontWeight: '800', flexShrink: 1, letterSpacing: -0.3},
  categoryDesc: {fontSize: 11, marginTop: 5, lineHeight: 16},
  homeBanner: {borderRadius: 19, padding: 23, marginTop: 24},
  bannerMarker: {height: 5, width: 29, borderRadius: 4, marginBottom: 15},
  bannerBrand: {fontSize: 11, letterSpacing: 1.5, fontWeight: '800'},
  bannerBody: {fontSize: 19, fontWeight: '800', lineHeight: 27, marginTop: 12},
  homeFootnote: {fontSize: 11, marginTop: 22, textAlign: 'center'},
  tabbar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderTopWidth:1,paddingHorizontal:5,paddingVertical:5,paddingBottom:10},
  tabbarButton:{minHeight:57,flex:1,alignItems:'center',justifyContent:'center',gap:4},
  tabbarIcon:{width:44,height:31,alignItems:'center',justifyContent:'center',borderRadius:12},
  tabbarLabel:{fontSize:10,fontWeight:'700',letterSpacing:-.1},
  tabInfoWrap:{paddingTop:32,paddingBottom:18,gap:12},
  profileRow:{minHeight:55,borderRadius:15,flexDirection:'row',alignItems:'center',paddingHorizontal:15,gap:12},
  educationChildren:{gap:10,marginTop:4},
  educationRow:{minHeight:79,borderRadius:17,paddingHorizontal:15,paddingVertical:11,flexDirection:'row',alignItems:'center',gap:12},
  educationIcon:{height:46,width:46,borderRadius:13,alignItems:'center',justifyContent:'center'},
  backButton: {marginTop: 28, marginBottom: 20, flexDirection: 'row', alignItems: 'center', gap: 8},
  backText: {fontSize: 14, fontWeight: '700'},
  detailIcon: {fontSize: 54, marginTop: 15, marginBottom: 20},
  detailSubtitle: {marginTop: 11, fontSize: 16},
  noticeCard: {marginTop: 29, padding: 23, borderRadius: 20},
  noticeHeading: {fontSize: 22, fontWeight: '800'},
  noticeText: {fontSize: 14, lineHeight: 23, marginTop: 10},
});