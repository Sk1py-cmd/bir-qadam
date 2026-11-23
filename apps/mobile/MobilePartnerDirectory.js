import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator, Image, Linking, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View,
} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import MobilePartnerOffers from './MobilePartnerOffers';

const copy = {
  uz: {
    explore: 'Hamkorlarni toping', search: 'Nomi bo‘yicha qidirish',
    empty: 'Hozircha takliflar yo‘q', emptyRegion: 'Bu hududda tasdiqlangan hamkorlar hali yo‘q.',
    emptyAll: 'Yangi hamkorlar tasdiqlangandan keyin shu yerda ko‘rinadi.',
    network: 'Ma’lumotlar yuklanmadi', retry: 'Qayta urinish',
    notConfigured: 'Hamkorlar katalogi hali ulanmagan',
    configure: 'Mobil katalogni ishga tushirish uchun ilova serveriga ulanish kerak.',
    loading: 'Hamkorlar yuklanmoqda', address: 'Manzil', phone: 'Qo‘ng‘iroq qilish',
    verified: 'Faol hamkor', back: 'Natijalarga qaytish',
    showMore: 'Yana ko‘rsatish', noPhoto: 'Rasm hozircha yo‘q', noPhone: 'Telefon ko‘rsatilmagan',
    results: 'Hamkorlar', all: 'Butun O‘zbekiston', noBooking: 'Buyurtma berish hali mavjud emas.',
  },
  ru: {
    explore: 'Найти партнёров', search: 'Поиск по названию',
    empty: 'Пока нет предложений', emptyRegion: 'В этом регионе пока нет подтверждённых партнёров.',
    emptyAll: 'Новые партнёры появятся после проверки администратора.',
    network: 'Не удалось загрузить данные', retry: 'Повторить',
    notConfigured: 'Каталог партнёров пока не подключён',
    configure: 'Для работы мобильного каталога необходимо настроить адрес сервера.',
    loading: 'Загружаем партнёров', address: 'Адрес', phone: 'Позвонить',
    verified: 'Активный партнёр', back: 'К списку',
    showMore: 'Показать ещё', noPhoto: 'Фото пока нет', noPhone: 'Телефон не указан',
    results: 'Партнёры', all: 'Весь Узбекистан', noBooking: 'Оформление заказов ещё не подключено.',
  },
  en: {
    explore: 'Discover partners', search: 'Search by name',
    empty: 'No listings yet', emptyRegion: 'No approved partners in this region yet.',
    emptyAll: 'New approved businesses will appear here.',
    network: 'Could not load partners', retry: 'Try again',
    notConfigured: 'The partner directory is not connected yet',
    configure: 'Configure the public website address to enable the mobile directory.',
    loading: 'Loading partners', address: 'Address', phone: 'Call',
    verified: 'Active partner', back: 'Back to results',
    showMore: 'Load more', noPhoto: 'No photo yet', noPhone: 'No public phone',
    results: 'Partners', all: 'Across Uzbekistan', noBooking: 'Orders are not available yet.',
  },
};

const baseUrl = (process.env.EXPO_PUBLIC_BIR_QADAM_WEB_URL || '').trim().replace(/\/+$/, '');
const allowedUrl = /^https:\/\/[^/]+$/i.test(baseUrl) || /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/i.test(baseUrl);
const FILTERS = {
  1: {kind: 'restaurant'},
  2: {kind: 'store'},
  3: {kind: 'service', category: 'delivery'},
  4: {kind: 'hotel'},
  6: {kind: 'service', category: 'medical'},
  7: {kind: 'service'},
  8: {}, // all verified partner categories
  9: {kind: 'service', category: 'barber'},
  10: {kind: 'service', category: 'beauty'},
  11: {kind: 'service', category: 'automotive'},
  12: {kind: 'service'}, // professionals (all approved service partners)
  14: {kind: 'service', category: 'education_courses'},
  15: {kind: 'service', category: 'education_tutors'},
  16: {kind: 'service', category: 'education_schools'},
  17: {kind: 'service', category: 'plumber'},
  18: {kind: 'service', category: 'electrician'},
  19: {kind: 'service', category: 'repairs'},
  20: {kind: 'service', category: 'cleaning'},
  21: {kind: 'service', category: 'car_wash'},
  22: {kind: 'service', category: 'laundry'},
  23: {kind: 'service', category: 'veterinary'},
  24: {kind: 'service', category: 'fitness'}
};

export const isPartnerCategory = index => Object.prototype.hasOwnProperty.call(FILTERS, index);

const pictureUrl = (path) => {
  if (!path || typeof path !== 'string') return null;
  if (path.startsWith('/') && allowedUrl) return baseUrl + path;
  if (/^https:\/\/[^/]+/i.test(path)) return path;
  return null;
};

function PartnerPhoto({uri, title, theme, size = 68}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);
  const url = pictureUrl(uri);
  return <View style={[styles.photo, {height: size, width: size, backgroundColor: theme.soft}]}>
    {url && !failed ?
      <Image source={{uri: url}} onError={() => setFailed(true)} resizeMode="cover" style={styles.photoImage} accessibilityLabel={title} /> :
      <Ionicons name="storefront-outline" size={size * 0.34} color={theme.muted} />}
  </View>;
}

export default function MobilePartnerDirectory({categoryIndex, locale, regionId, theme}) {
  const t = copy[locale] || copy.uz;
  const [query, setQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [offset, setOffset] = useState(0);
  const [rows, setRows] = useState([]);
  const [more, setMore] = useState(false);
  const [status, setStatus] = useState('idle');
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState(null);
  const filters = FILTERS[categoryIndex];

  useEffect(() => {
    const timer = setTimeout(() => {setAppliedQuery(query.trim()); setOffset(0);}, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    setSelected(null);
    setOffset(0);
    setRows([]);
  }, [categoryIndex, regionId]);

  useEffect(() => {
    if (!allowedUrl || !filters) {
      setStatus('unconfigured');
      setRows([]);
      setMore(false);
      return;
    }
    const aborter = new AbortController();
    setStatus('loading');
    const params = new URLSearchParams({offset: String(offset)});
    if (filters.kind) params.set('kind', filters.kind);
    if (filters.category) params.set('category', filters.category);
    if (regionId && regionId !== 'all') params.set('region', regionId);
    if (appliedQuery) params.set('q', appliedQuery);
    fetch(baseUrl + '/api/market/partners?' + params.toString(), {
      signal: aborter.signal, headers: {Accept: 'application/json'},
    }).then(async response => {
      if (!response.ok) throw new Error('catalog unavailable');
      const payload = await response.json();
      if (!Array.isArray(payload.data) || typeof payload.has_more !== 'boolean') throw new Error('invalid catalog data');
      if (!aborter.signal.aborted) {
        const validRows = payload.data.filter(item => item && typeof item.id === 'string' && typeof item.name === 'string');
        setRows(previous => offset === 0 ? validRows : [...previous, ...validRows.filter(item => !previous.some(p => p.id === item.id))]);
        setMore(payload.has_more);
        setStatus('ready');
      }
    }).catch(() => {if (!aborter.signal.aborted) setStatus('error');});
    return () => aborter.abort();
  }, [categoryIndex, regionId, filters, offset, appliedQuery, retry]);

  const openCall = async value => {
    if (!/^\+998\d{9}$/.test(value || '')) return;
    const uri = 'tel:' + value;
    try {
      if (await Linking.canOpenURL(uri)) await Linking.openURL(uri);
    } catch (e) {console.warn('Phone app unavailable');}
  };

  if (selected) {
    return <View style={styles.page}>
      <Pressable accessibilityRole="button" style={styles.back} onPress={() => setSelected(null)}>
        <Ionicons name="arrow-back" color={theme.muted} size={18}/>
        <Text style={[styles.backText, {color: theme.muted}]}>{t.back}</Text>
      </Pressable>
      <View style={[styles.detailCard, {backgroundColor: theme.card}]}>
        <PartnerPhoto uri={selected.photoUrl} title={selected.name} theme={theme} size={126}/>
        <View style={styles.activeBadge}>
          <Ionicons name="checkmark-circle" size={16} color={theme.ink}/>
          <Text style={[styles.badgeText, {color: theme.ink}]}>{t.verified}</Text>
        </View>
        <Text style={[styles.detailTitle, {color: theme.text}]}>{selected.name}</Text>
        {Boolean(selected.description) && <Text style={[styles.detailDescription, {color: theme.muted}]}>{selected.description}</Text>}
        <View style={styles.detailMeta}>
          <Ionicons name="location-outline" size={17} color={theme.muted}/>
          <Text style={[styles.detailMetaText, {color: theme.muted}]}>{[selected.city, selected.address].filter(Boolean).join(' · ')}</Text>
        </View>
        {selected.publicPhone ?
          <Pressable accessibilityRole="button" onPress={() => openCall(selected.publicPhone)} style={[styles.actionButton, {backgroundColor: theme.accent}]}>
            <Ionicons name="call-outline" size={19} color={theme.ink}/>
            <Text style={[styles.actionText, {color: theme.ink}]}>{t.phone}</Text>
          </Pressable> :
          <Text style={[styles.note, {color: theme.muted}]}>{t.noPhone}</Text>}
      </View>
      {['store','restaurant'].includes(selected.kind)&&
        <MobilePartnerOffers partnerId={selected.id} locale={locale} theme={theme}/>}
      <Text style={[styles.notice, {color: theme.muted}]}>{t.noBooking}</Text>
    </View>;
  }

  return <View style={styles.page}>
    <Text style={[styles.eyebrow, {color: theme.muted}]}>{t.results.toUpperCase()}</Text>
    <View style={[styles.searchBar, {backgroundColor: theme.card}]}>
      <Ionicons name="search-outline" size={19} color={theme.muted}/>
      <TextInput
        value={query} onChangeText={setQuery} placeholder={t.search} placeholderTextColor={theme.muted}
        style={[styles.input, {color: theme.text}]} maxLength={100} clearButtonMode="while-editing"
        autoCapitalize="none" returnKeyType="search" accessibilityLabel={t.search}
      />
      {query.length > 0 && <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Clear search">
        <Ionicons name="close-circle" color={theme.muted} size={19}/>
      </Pressable>}
    </View>

    {status === 'unconfigured' ?
      <View style={[styles.stateCard, {backgroundColor: theme.card}]}>
        <Ionicons name="link-outline" size={30} color={theme.muted}/>
        <Text style={[styles.stateTitle, {color: theme.text}]}>{t.notConfigured}</Text>
        <Text style={[styles.stateBody, {color: theme.muted}]}>{t.configure}</Text>
      </View> :
    status === 'error' ?
      <View style={[styles.stateCard, {backgroundColor: theme.card}]}>
        <Ionicons name="cloud-offline-outline" size={30} color={theme.muted}/>
        <Text style={[styles.stateTitle, {color: theme.text}]}>{t.network}</Text>
        <Pressable style={[styles.retry, {backgroundColor: theme.accent}]} accessibilityRole="button" onPress={() => setRetry(x => x + 1)}>
          <Text style={[styles.actionText, {color: theme.ink}]}>{t.retry}</Text>
        </Pressable>
      </View> :
    status === 'loading' && rows.length === 0 ?
      <View style={styles.busy}><ActivityIndicator size="small" color={theme.muted}/><Text style={[styles.stateBody,{color:theme.muted}]}>{t.loading}</Text></View> :
    status === 'ready' && rows.length === 0 ?
      <View style={[styles.stateCard, {backgroundColor: theme.card}]}>
        <Ionicons name="storefront-outline" size={34} color={theme.muted}/>
        <Text style={[styles.stateTitle, {color: theme.text}]}>{t.empty}</Text>
        <Text style={[styles.stateBody, {color: theme.muted}]}>{regionId === 'all' ? t.emptyAll : t.emptyRegion}</Text>
      </View> : <>
        {rows.map(item => <Pressable accessibilityRole="button" key={item.id} onPress={() => setSelected(item)}
          style={[styles.partnerRow, {backgroundColor: theme.card}]}>
          <PartnerPhoto uri={item.photoUrl} title={item.name} theme={theme}/>
          <View style={styles.partnerCopy}>
            <Text numberOfLines={2} style={[styles.partnerName, {color: theme.text}]}>{item.name}</Text>
            <Text numberOfLines={2} style={[styles.partnerLocation, {color: theme.muted}]}>{[item.city,item.address].filter(Boolean).join(' · ')}</Text>
            <View style={styles.verifiedInline}>
              <Ionicons name="checkmark-circle-outline" color={theme.muted} size={13}/>
              <Text style={[styles.verifiedText, {color: theme.muted}]}>{t.verified}</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" color={theme.muted} size={19}/>
        </Pressable>)}
        {status === 'loading' && <ActivityIndicator style={styles.busyMore} color={theme.muted}/>}
        {status === 'ready' && more && <Pressable style={[styles.moreButton, {backgroundColor: theme.card}]} accessibilityRole="button"
          onPress={() => setOffset(current => current + 24)}>
          <Text style={[styles.moreText, {color: theme.text}]}>{t.showMore}</Text>
          <Ionicons name="arrow-down" size={17} color={theme.text}/>
        </Pressable>}
      </>}
  </View>;
}

const styles = StyleSheet.create({
  page: {paddingTop: 12, paddingBottom: 24},
  eyebrow: {fontSize: 11, fontWeight: '700', letterSpacing: 1.3, marginBottom: 11},
  searchBar: {height: 52, borderRadius: 16, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, gap: 10, marginBottom: 18},
  input: {fontSize: 15, flex: 1, minWidth: 0, height: '100%'},
  partnerRow: {borderRadius: 18, padding: 12, minHeight: 96, flexDirection: 'row', gap: 13, alignItems: 'center', marginBottom: 10},
  photo: {borderRadius: 15, overflow: 'hidden', justifyContent: 'center', alignItems: 'center'},
  photoImage: {height: '100%', width: '100%'},
  partnerCopy: {flex: 1, minWidth: 0},
  partnerName: {fontSize: 16, fontWeight: '700', letterSpacing: -0.2, lineHeight: 22},
  partnerLocation: {fontSize: 12, lineHeight: 18, marginTop: 4},
  verifiedInline: {flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 7},
  verifiedText: {fontSize: 11},
  back: {flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 17},
  backText: {fontSize: 13, fontWeight: '600'},
  detailCard: {borderRadius: 24, padding: 20, alignItems: 'flex-start'},
  activeBadge: {flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 20},
  badgeText: {fontSize: 11, fontWeight: '700'},
  detailTitle: {fontSize: 27, lineHeight: 32, letterSpacing: -0.8, fontWeight: '800', marginTop: 12},
  detailDescription: {fontSize: 14, lineHeight: 21, marginTop: 11},
  detailMeta: {flexDirection: 'row', alignItems: 'flex-start', gap: 7, marginTop: 18},
  detailMetaText: {flex: 1, fontSize: 13, lineHeight: 19},
  actionButton: {height: 49, marginTop: 26, alignSelf: 'stretch', borderRadius: 14, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10},
  actionText: {fontSize: 14, fontWeight: '800'},
  note: {fontSize: 12, marginTop: 18},
  notice: {fontSize: 12, lineHeight: 18, marginTop: 15, textAlign: 'center'},
  stateCard: {minHeight: 206, borderRadius: 20, paddingHorizontal: 22, paddingVertical: 31, alignItems: 'center', justifyContent: 'center'},
  stateTitle: {fontSize: 18, fontWeight: '700', textAlign: 'center', lineHeight: 25, marginTop: 13},
  stateBody: {fontSize: 13, lineHeight: 20, marginTop: 9, textAlign: 'center'},
  retry: {borderRadius: 13, paddingHorizontal: 21, paddingVertical: 12, marginTop: 20},
  busy: {minHeight: 150, alignItems: 'center', justifyContent: 'center', gap: 12},
  busyMore: {marginVertical: 15},
  moreButton: {borderRadius: 14, marginTop: 9, minHeight: 48, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 10},
  moreText: {fontSize: 13, fontWeight: '700'},
});
