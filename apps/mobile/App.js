import React, {useEffect, useRef, useState} from 'react';
import {
  AccessibilityInfo, Animated, Image, Modal, Pressable, SafeAreaView,
  ScrollView, StatusBar, StyleSheet, Text, useColorScheme,
  useWindowDimensions, View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// All photographs are real, credited Uzbekistan photographs from Unsplash.
// A calm fallback remains visible if a remote image cannot load.
const PHOTOS = [
  {id: 'tashkent-people', uri: 'https://images.unsplash.com/photo-1654861857587-9f2aafece7ad?auto=format&fit=crop&w=1000&q=78', by: 'Dmitriy Efimov', place: 'Toshkent'},
  {id: 'chorsu-woman', uri: 'https://images.unsplash.com/photo-1743416982500-cd1f71ad7bb1?auto=format&fit=crop&w=1000&q=78', by: 'Dasha Novikova', place: 'Chorsu, Toshkent'},
  {id: 'registan', uri: 'https://images.unsplash.com/photo-1763144967763-2a8a98cb8431?auto=format&fit=crop&w=1000&q=78', by: 'LKHTK', place: 'Samarqand'},
  {id: 'tashkent-cafe', uri: 'https://images.unsplash.com/photo-1679312077871-b9fa1df308aa?auto=format&fit=crop&w=1000&q=78', by: 'Kristina Goncharova', place: 'Toshkent'},
  {id: 'tashkent-young-man', uri: 'https://images.unsplash.com/photo-1774810305765-52542714e548?auto=format&fit=crop&w=1000&q=78', by: 'Mehmet Can Özgümüş', place: 'Toshkent'},
  {id: 'chorsu-people', uri: 'https://images.unsplash.com/photo-1743416982529-a3af4fbad124?auto=format&fit=crop&w=1000&q=78', by: 'Dasha Novikova', place: 'Chorsu, Toshkent'},
  {id: 'tashkent-evening', uri: 'https://images.unsplash.com/photo-1792173680392-e579ad2318fd?auto=format&fit=crop&w=1000&q=78', by: 'Bernd Dittrich', place: 'Toshkent'},
];

const PALETTES = {
  sage: {name: 'Sage', accent: '#D8F28A', ink: '#1F3325'},
  blue: {name: 'Blue', accent: '#B9D9F5', ink: '#18334C'},
  clay: {name: 'Clay', accent: '#F0CCB2', ink: '#51352C'},
  lilac: {name: 'Lilac', accent: '#DCD3F6', ink: '#342D56'},
};

const WORDS = {
  uz: {
    tag: 'O‘ZBEKISTON — BIR QADAM NARIDA',
    slides: [
      ['Har bir kunning o‘z yo‘li bor.', 'Shaharni o‘zingizga qulay tarzda kashf eting.'],
      ['Yaqiningizdagi hamma narsa.', 'Do‘konlar, bozorlar va kerakli manzillar bir joyda.'],
      ['Yangi joylarga yaqinroq.', 'Safaringizni bir qadamdan boshlang.'],
      ['Sevimli joylaringizni toping.', 'Kafe va restoranlarni oson kashf eting.'],
      ['Shaharda o‘z ritmingizda.', 'Kundalik ishlar uchun qulay xizmatlar.'],
      ['Odamlar va imkoniyatlar.', 'Mahalliy xizmatlar bilan oson bog‘laning.'],
      ['Bir qadam. Ko‘p imkoniyat.', 'O‘zbekiston bo‘ylab hayot va sayohat uchun.'],
    ],
    next: 'Davom etish', start: 'Boshlash', skip: 'O‘tkazib yuborish',
    settings: 'Sozlamalar', language: 'Til', appearance: 'Ko‘rinish',
    color: 'Rang', mode: 'Rejim', system: 'Tizim', light: 'Yorug‘', dark: 'Tungi',
    close: 'Tayyor', preview: 'Kirish slaydlarini ko‘rish',
    homeTag: 'BIR QADAM', homeTitle: 'Kerakli hamma narsa.\nBir qadam narida.',
    location: 'O‘zbekiston bo‘ylab', find: 'Xizmatni tanlang', services: 'Xizmatlar',
    coming: 'Tez orada', comingText: 'Bu xizmat hozircha mobil prototipda. Buyurtma berish keyingi bosqichda qo‘shiladi.',
    back: 'Bosh sahifa', status: 'Mobil ilova prototipi',
    categories: ['Taksi', 'Restoranlar', 'Do‘konlar', 'Yetkazish', 'Mehmonxonalar', 'Transport', 'Tibbiyot', 'Boshqa'],
    descriptions: ['Shahar bo‘ylab', 'Taom va kafe', 'Xaridlar', 'Jo‘natmalar', 'Dam olish', 'Shaharlararo', 'Yaqin yordam', 'Ko‘proq xizmat'],
  },
  ru: {
    tag: 'УЗБЕКИСТАН — НА РАССТОЯНИИ ШАГА',
    slides: [
      ['У каждого дня свой маршрут.', 'Открывайте город в своём ритме.'],
      ['Всё нужное рядом.', 'Магазины, рынки и полезные места в одном приложении.'],
      ['Ближе к новым открытиям.', 'Каждое путешествие начинается с первого шага.'],
      ['Находите любимые места.', 'Кафе и рестораны — без лишних поисков.'],
      ['Город в вашем ритме.', 'Удобные сервисы для повседневных дел.'],
      ['Ближе к людям и возможностям.', 'Находите местные услуги проще.'],
      ['Один шаг. Много возможностей.', 'Для жизни и путешествий по Узбекистану.'],
    ],
    next: 'Далее', start: 'Начать', skip: 'Пропустить',
    settings: 'Настройки', language: 'Язык', appearance: 'Оформление',
    color: 'Цвет', mode: 'Режим', system: 'Система', light: 'Светлая', dark: 'Тёмная',
    close: 'Готово', preview: 'Посмотреть слайды входа',
    homeTag: 'BIR QADAM', homeTitle: 'Всё нужное.\nВ одном шаге.',
    location: 'По Узбекистану', find: 'Выберите услугу', services: 'Услуги',
    coming: 'Скоро', comingText: 'В мобильном прототипе этот сервис пока недоступен. Оформление заказов добавим позже.',
    back: 'На главную', status: 'Прототип мобильного приложения',
    categories: ['Такси', 'Рестораны', 'Магазины', 'Доставка', 'Отели', 'Транспорт', 'Медицина', 'Другое'],
    descriptions: ['По городу', 'Еда и кафе', 'Покупки', 'Посылки', 'Отдых', 'Межгород', 'Помощь рядом', 'Все услуги'],
  },
  en: {
    tag: 'UZBEKISTAN — ONE STEP AWAY',
    slides: [
      ['Every day has its own way.', 'Explore the city at your own pace.'],
      ['Everything you need, nearby.', 'Shops, markets and useful places together.'],
      ['Closer to what’s next.', 'Every journey starts with a single step.'],
      ['Find your favourite spots.', 'Discover cafés and restaurants with ease.'],
      ['Your city, your rhythm.', 'Everyday services without the hassle.'],
      ['Closer to local life.', 'Connect with services around you.'],
      ['One step. More possibilities.', 'For everyday life and travel in Uzbekistan.'],
    ],
    next: 'Continue', start: 'Get started', skip: 'Skip',
    settings: 'Settings', language: 'Language', appearance: 'Appearance',
    color: 'Colour', mode: 'Mode', system: 'System', light: 'Light', dark: 'Dark',
    close: 'Done', preview: 'View welcome slides',
    homeTag: 'BIR QADAM', homeTitle: 'Everything you need.\nOne step away.',
    location: 'Across Uzbekistan', find: 'Choose a service', services: 'Services',
    coming: 'Coming soon', comingText: 'This service is not yet available in the mobile prototype. Ordering will be added later.',
    back: 'Home', status: 'Mobile app prototype',
    categories: ['Taxi', 'Restaurants', 'Shops', 'Delivery', 'Hotels', 'Transport', 'Medical', 'More'],
    descriptions: ['Around town', 'Food and cafés', 'Shopping', 'Parcels', 'Places to stay', 'Between cities', 'Nearby care', 'More services'],
  },
};
const ICONS = ['🚕', '🍽️', '🛍️', '📦', '🛏️', '🚌', '✚', '•••'];
const PREF_KEYS = ['bq.mobile.language', 'bq.mobile.palette', 'bq.mobile.mode', 'bq.mobile.introDone'];

function Label({children, style, ...props}) {
  return <Text style={style} {...props}>{children}</Text>;
}

export default function App() {
  const scheme = useColorScheme();
  const {width, height} = useWindowDimensions();
  const [ready, setReady] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [lang, setLang] = useState('uz');
  const [palette, setPalette] = useState('sage');
  const [mode, setMode] = useState('system');
  const [slide, setSlide] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [screen, setScreen] = useState(null);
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

  useEffect(() => {
    let active = true;
    AsyncStorage.multiGet(PREF_KEYS).then(entries => {
      if (!active) return;
      const prefs = Object.fromEntries(entries);
      if (WORDS[prefs[PREF_KEYS[0]]]) setLang(prefs[PREF_KEYS[0]]);
      if (PALETTES[prefs[PREF_KEYS[1]]]) setPalette(prefs[PREF_KEYS[1]]);
      if (['system', 'light', 'dark'].includes(prefs[PREF_KEYS[2]])) setMode(prefs[PREF_KEYS[2]]);
      setIntroDone(prefs[PREF_KEYS[3]] === 'yes');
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

  useEffect(() => {
    if (!ready || introDone) return;
    Image.prefetch(PHOTOS[(slide + 1) % PHOTOS.length].uri).catch(() => {});
  }, [slide, ready, introDone]);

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
    setSlide(0);
    setIntroDone(false);
  };

  const settingsSheet = (
    <Modal visible={settingsOpen} transparent animationType="fade" onRequestClose={() => setSettingsOpen(false)}>
      <View style={s.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setSettingsOpen(false)} accessibilityLabel={copy.close} />
        <View style={[s.modalSheet, {backgroundColor: surface, maxWidth: 500, width: '100%'}]}>
          <View style={s.modalHeader}>
            <Label style={[s.modalTitle, {color: foreground}]}>{copy.settings}</Label>
            <Pressable onPress={() => setSettingsOpen(false)} style={[s.xButton, {backgroundColor: bg}]} accessibilityRole="button" accessibilityLabel={copy.close}>
              <Label style={[s.xText, {color: foreground}]}>×</Label>
            </Pressable>
          </View>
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
          <Pressable onPress={() => setSettingsOpen(false)} accessibilityRole="button" style={[s.doneButton, {backgroundColor: brand.accent}]}>
            <Label style={[s.doneText, {color: brand.ink}]}>{copy.close}</Label>
          </Pressable>
        </View>
      </View>
    </Modal>
  );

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
          <Animated.Image key={PHOTOS[slide].id} source={{uri: PHOTOS[slide].uri}} resizeMode="cover" onError={() => setBroken(old => ({...old, [PHOTOS[slide].id]: true}))} style={[StyleSheet.absoluteFillObject, {width, height, opacity: fade}]} />
        )}
        <View pointerEvents="none" style={[StyleSheet.absoluteFillObject, {backgroundColor: 'rgba(9,20,16,0.20)'}]} />
        <SafeAreaView style={s.introSafe}>
          <View style={s.introTop}>
            <View style={s.introLogo}>
              <Label style={s.logoWhite}>BIR QADAM</Label>
              <View style={[s.logoDot, {backgroundColor: brand.accent}]} />
            </View>
            <Pressable onPress={() => setSettingsOpen(true)} style={s.introSettings} accessibilityRole="button" accessibilityLabel={copy.settings}>
              <Label style={s.introSettingsText}>{lang.toUpperCase()}  ·  ⚙</Label>
            </Pressable>
          </View>
          <View style={{flex: 1}} />
          <View style={[s.introBottom, {paddingHorizontal: compact ? 22 : 30}]}>
            <View style={[s.bottomDim, StyleSheet.absoluteFillObject]} pointerEvents="none" />
            <View style={{maxWidth: 540, width: '100%', alignSelf: 'center'}}>
              <Label style={[s.introTag, {color: brand.accent}]}>{copy.tag}</Label>
              <Label style={[s.introHeading, {fontSize: compact ? 35 : Math.min(42, width * 0.108)}]}>{copy.slides[slide][0]}</Label>
              <Label style={s.introDescription}>{copy.slides[slide][1]}</Label>
              <View style={s.progress} accessibilityLabel={(slide + 1) + ' / ' + PHOTOS.length}>
                {PHOTOS.map((item, index) => (
                  <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={(index + 1) + ' / ' + PHOTOS.length} onPress={() => setSlide(index)} style={[s.progressBar, {backgroundColor: index === slide ? brand.accent : 'rgba(255,255,255,0.42)'}]} />
                ))}
              </View>
              <Pressable accessibilityRole="button" onPress={() => slide === PHOTOS.length - 1 ? finishIntro() : goSlide(1)} style={[s.introButton, {backgroundColor: brand.accent}]}>
                <Label style={[s.introButtonText, {color: brand.ink}]}>{slide === PHOTOS.length - 1 ? copy.start : copy.next}</Label>
                <Label style={[s.introArrow, {color: brand.ink}]}>→</Label>
              </Pressable>
              <View style={s.footRow}>
                <Pressable accessibilityRole="button" onPress={finishIntro} hitSlop={12}>
                  <Label style={s.skip}>{copy.skip}</Label>
                </Pressable>
                <Label style={s.credit} numberOfLines={1}>{PHOTOS[slide].place} · {PHOTOS[slide].by}</Label>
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
      <ScrollView contentContainerStyle={[s.homeScroll, {minHeight: height * 0.86}]} showsVerticalScrollIndicator={false}>
        <View style={[s.homeWrap, {maxWidth: 600}]}>
          <View style={s.homeTop}>
            <View>
              <Label style={[s.homeBrand, {color: foreground}]}>BIR QADAM</Label>
              <Label style={[s.homeLocation, {color: secondary}]}>⌖  {copy.location}</Label>
            </View>
            <Pressable onPress={() => setSettingsOpen(true)} accessibilityRole="button" accessibilityLabel={copy.settings} style={[s.homeSettings, {backgroundColor: surface}]}>
              <Label style={[s.homeSettingsGlyph, {color: foreground}]}>⚙</Label>
            </Pressable>
          </View>
          {screen ? (
            <>
              <Pressable onPress={() => setScreen(null)} accessibilityRole="button" style={s.backButton}>
                <Label style={[s.backText, {color: secondary}]}>←  {copy.back}</Label>
              </Pressable>
              <Label style={s.detailIcon}>{ICONS[screen]}</Label>
              <Label style={[s.homeHeading, {color: foreground}]}>{copy.categories[screen]}</Label>
              <Label style={[s.detailSubtitle, {color: secondary}]}>{copy.descriptions[screen]}</Label>
              <View style={[s.noticeCard, {backgroundColor: surface}]}>
                <Label style={[s.noticeHeading, {color: foreground}]}>{copy.coming}</Label>
                <Label style={[s.noticeText, {color: secondary}]}>{copy.comingText}</Label>
              </View>
            </>
          ) : (
            <>
              <View style={s.heroSection}>
                <Label style={[s.homeEyebrow, {color: secondary}]}>{copy.homeTag}</Label>
                <Label style={[s.homeHeading, {color: foreground, fontSize: compact ? 31 : 35}]}>{copy.homeTitle}</Label>
              </View>
              <View style={[s.searchCard, {backgroundColor: surface}]}>
                <Label style={[s.searchGlyph, {color: secondary}]}>⌕</Label>
                <Label style={[s.searchText, {color: secondary}]}>{copy.find}</Label>
              </View>
              <View style={s.sectionHead}>
                <Label style={[s.sectionTitle, {color: foreground}]}>{copy.services}</Label>
                <View style={[s.sectionMark, {backgroundColor: brand.accent}]} />
              </View>
              <View style={s.categories}>
                {copy.categories.map((name, index) => (
                  <Pressable accessibilityRole="button" key={index} onPress={() => setScreen(index)} style={[s.category, {backgroundColor: surface, width: compact ? '48.3%' : '48.6%'}]}>
                    <View style={[s.categoryIconWrap, {backgroundColor: bg}]}>
                      <Label style={s.categoryIcon}>{ICONS[index]}</Label>
                    </View>
                    <Label style={[s.categoryName, {color: foreground}]}>{name}</Label>
                    <Label style={[s.categoryDesc, {color: secondary}]}>{copy.descriptions[index]}</Label>
                  </Pressable>
                ))}
              </View>
              <View style={[s.homeBanner, {backgroundColor: brand.accent}]}>
                <Label style={[s.bannerBrand, {color: brand.ink}]}>BIR QADAM</Label>
                <Label style={[s.bannerBody, {color: brand.ink}]}>{copy.slides[6][0]}</Label>
              </View>
              <Label style={[s.homeFootnote, {color: secondary}]}>{copy.status}</Label>
            </>
          )}
        </View>
      </ScrollView>
      {settingsSheet}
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
  bottomDim: {backgroundColor: 'rgba(8,19,17,0.77)'},
  introTag: {fontSize: 10, fontWeight: '800', letterSpacing: 1.6, marginBottom: 15},
  introHeading: {fontWeight: '800', color: '#FFF', letterSpacing: -1.1, lineHeight: 47, marginBottom: 13},
  introDescription: {fontSize: 15, lineHeight: 23, color: '#E4EAE6', maxWidth: 410, minHeight: 48},
  progress: {flexDirection: 'row', gap: 6, marginTop: 28, marginBottom: 24},
  progressBar: {height: 3, borderRadius: 3, flex: 1, minHeight: 3},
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
  replay: {marginTop: 24, paddingVertical: 8},
  replayText: {fontSize: 13, fontWeight: '600'},
  doneButton: {height: 50, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginTop: 22},
  doneText: {fontSize: 15, fontWeight: '800'},
  homeScroll: {paddingHorizontal: 20, paddingTop: 19, paddingBottom: 35},
  homeWrap: {width: '100%', alignSelf: 'center'},
  homeTop: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  homeBrand: {fontSize: 17, fontWeight: '900', letterSpacing: 1.6},
  homeLocation: {fontSize: 12, fontWeight: '600', marginTop: 6},
  homeSettings: {height: 42, width: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center'},
  homeSettingsGlyph: {fontSize: 22},
  heroSection: {marginTop: 46, marginBottom: 22},
  homeEyebrow: {fontSize: 10, fontWeight: '800', letterSpacing: 1.6, marginBottom: 12},
  homeHeading: {fontSize: 35, fontWeight: '800', lineHeight: 41, letterSpacing: -1.2},
  searchCard: {height: 56, borderRadius: 16, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18},
  searchGlyph: {fontSize: 28, marginRight: 13},
  searchText: {fontSize: 14, fontWeight: '500'},
  sectionHead: {marginTop: 34, marginBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 9},
  sectionTitle: {fontSize: 21, fontWeight: '800'},
  sectionMark: {height: 8, width: 8, borderRadius: 4},
  categories: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12},
  category: {borderRadius: 19, padding: 15, minHeight: 136},
  categoryIconWrap: {height: 39, width: 39, borderRadius: 13, alignItems: 'center', justifyContent: 'center'},
  categoryIcon: {fontSize: 21},
  categoryName: {fontSize: 16, fontWeight: '800', marginTop: 11},
  categoryDesc: {fontSize: 11, marginTop: 4},
  homeBanner: {borderRadius: 21, padding: 23, marginTop: 25},
  bannerBrand: {fontSize: 11, letterSpacing: 1.5, fontWeight: '800'},
  bannerBody: {fontSize: 23, fontWeight: '800', marginTop: 12},
  homeFootnote: {fontSize: 11, marginTop: 22, textAlign: 'center'},
  backButton: {marginTop: 35, marginBottom: 20},
  backText: {fontSize: 14, fontWeight: '700'},
  detailIcon: {fontSize: 54, marginTop: 15, marginBottom: 20},
  detailSubtitle: {marginTop: 11, fontSize: 16},
  noticeCard: {marginTop: 29, padding: 23, borderRadius: 20},
  noticeHeading: {fontSize: 22, fontWeight: '800'},
  noticeText: {fontSize: 14, lineHeight: 23, marginTop: 10},
});