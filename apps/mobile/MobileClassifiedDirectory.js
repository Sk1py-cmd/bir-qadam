// BIR QADAM native approved classifieds. Read-only: no posting or payment.
import React,{useEffect,useState} from 'react';
import {ActivityIndicator,Linking,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
const configured=(process.env.EXPO_PUBLIC_BIR_QADAM_WEB_URL||'').trim().replace(/\/+$/,'');
const allowed=/^https:\/\/[^/]+$/i.test(configured) || /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/i.test(configured);
const dictionary={
 uz:{title:"E’lonlar",subtitle:"Faqat tasdiqlangan e’lonlar",search:"E’lonlarni qidirish",loading:"E’lonlar yuklanmoqda…",unconfigured:"E’lonlarni ko‘rsatish uchun mobil server manzilini sozlang.",unavailable:"Ma’lumotlar yuklanmadi",retry:"Qayta urinish",empty:"Hozircha tasdiqlangan e’lonlar yo‘q",more:"Yana ko‘rsatish",back:"E’lonlarga qaytish",call:"Qo‘ng‘iroq qilish",currency:"so‘m",categories:["Barchasi","Tovarlar","Xizmatlar","Ish","Uy-joy","Transport","Boshqa"]},
 ru:{title:"Объявления",subtitle:"Только объявления после проверки",search:"Поиск объявлений",loading:"Загружаем объявления…",unconfigured:"Для объявлений настройте адрес сервера приложения.",unavailable:"Не удалось загрузить объявления",retry:"Повторить",empty:"Подтверждённых объявлений пока нет",more:"Показать ещё",back:"К объявлениям",call:"Позвонить",currency:"сум",categories:["Все","Товары","Услуги","Работа","Недвижимость","Транспорт","Другое"]},
 en:{title:"Classifieds",subtitle:"Approved listings only",search:"Search listings",loading:"Loading listings…",unconfigured:"Set the app server URL to view classifieds.",unavailable:"Unable to load listings",retry:"Retry",empty:"No approved listings yet",more:"Load more",back:"Back to listings",call:"Call",currency:"UZS",categories:["All","Items","Services","Jobs","Property","Vehicles","Other"]}
};
const filters=['','items','services','jobs','property','vehicles','other'];
const fmt=(price,locale)=>{if(price==null||!/^\d+$/.test(String(price)))return '';return new Intl.NumberFormat(locale==='ru'?'ru-RU':locale==='en'?'en-US':'uz-UZ').format(Number(price));};
export default function MobileClassifiedDirectory({locale='uz',theme}){
 const t=dictionary[locale]||dictionary.uz;
 const [query,setQuery]=useState(''),[applied,setApplied]=useState('');
 const [category,setCategory]=useState(''),[offset,setOffset]=useState(0);
 const [items,setItems]=useState([]),[more,setMore]=useState(false),[status,setStatus]=useState('loading'),[retry,setRetry]=useState(0);
 const [selected,setSelected]=useState(null);
 useEffect(()=>{const timer=setTimeout(()=>{setApplied(query.trim());setOffset(0);setItems([]);setSelected(null);},320);return()=>clearTimeout(timer);},[query]);
 useEffect(()=>{
  if(!allowed){setStatus('unconfigured');setItems([]);return;}
  const controller=new AbortController();setStatus('loading');
  const qs=new URLSearchParams({offset:String(offset)});
  if(category)qs.set('category',category);
  if(applied)qs.set('q',applied);
  fetch(configured+'/api/market/classifieds?'+qs.toString(),{signal:controller.signal,headers:{Accept:'application/json'}})
   .then(async r=>{if(!r.ok)throw Error('unavailable');return r.json();})
   .then(payload=>{
    if(controller.signal.aborted)return;
    if(!Array.isArray(payload.data)||typeof payload.has_more!=='boolean')throw Error('bad_payload');
    const valid=payload.data.filter(x=>x&&typeof x.id==='string'&&typeof x.title==='string'&&typeof x.description==='string');
    setItems(old=>offset===0?valid:[...old,...valid.filter(x=>!old.some(y=>y.id===x.id))]);
    setMore(payload.has_more);setStatus('ready');
   }).catch(()=>{if(!controller.signal.aborted){setStatus('error');setMore(false)}});
  return()=>controller.abort();
 },[category,offset,applied,retry]);
 const selectCategory=v=>{setCategory(v);setOffset(0);setItems([]);setSelected(null);};
 const phone=async value=>{if(!/^\+998\d{9}$/.test(value||''))return;try{const url='tel:'+value;if(await Linking.canOpenURL(url))await Linking.openURL(url);}catch{}};
 const label=(title,size=16)=> <Text style={{fontSize:size,fontWeight:'800',color:theme.text}}>{title}</Text>;
 if(selected)return <View style={styles.root}>
  <Pressable style={styles.back} onPress={()=>setSelected(null)} accessibilityRole="button"><Ionicons name="arrow-back" color={theme.muted} size={18}/><Text style={{color:theme.muted,fontWeight:'700'}}>{t.back}</Text></Pressable>
  <View style={[styles.detail,{backgroundColor:theme.card}]}>
   {label(selected.title,24)}
   <Text style={[styles.meta,{color:theme.muted}]}>{selected.city}</Text>
   <Text style={[styles.description,{color:theme.text}]}>{selected.description}</Text>
   {fmt(selected.price,locale)!==''&&<Text style={[styles.price,{color:theme.text}]}>{fmt(selected.price,locale)} {t.currency}</Text>}
   {/^\+998\d{9}$/.test(selected.phone||'')&&<Pressable onPress={()=>phone(selected.phone)} accessibilityRole="button" style={[styles.action,{backgroundColor:theme.accent}]}><Ionicons name="call-outline" size={18} color={theme.ink}/><Text style={{color:theme.ink,fontWeight:'800'}}>{t.call}</Text></Pressable>}
  </View>
 </View>;
 return <View style={styles.root}>
  <Text style={[styles.title,{color:theme.text}]}>{t.title}</Text><Text style={[styles.meta,{color:theme.muted}]}>{t.subtitle}</Text>
  <View style={[styles.search,{backgroundColor:theme.card}]}><Ionicons name="search-outline" size={18} color={theme.muted}/><TextInput style={[styles.input,{color:theme.text}]} value={query} onChangeText={setQuery} placeholder={t.search} placeholderTextColor={theme.muted} maxLength={100} autoCapitalize="none"/></View>
  <View style={styles.filters}>{filters.map((v,i)=><Pressable key={v} accessibilityRole="button" accessibilityState={{selected:category===v}} onPress={()=>selectCategory(v)} style={[styles.filter,{backgroundColor:category===v?theme.accent:theme.card}]}><Text style={{fontSize:11,fontWeight:'700',color:category===v?theme.ink:theme.text}}>{t.categories[i]}</Text></Pressable>)}</View>
  {['unconfigured','error'].includes(status)?<View style={[styles.empty,{backgroundColor:theme.card}]}><Ionicons name="cloud-offline-outline" size={25} color={theme.muted}/><Text style={[styles.stateText,{color:theme.text}]}>{status==='error'?t.unavailable:t.unconfigured}</Text>{status==='error'&&<Pressable onPress={()=>setRetry(v=>v+1)} accessibilityRole="button" style={[styles.action,{backgroundColor:theme.accent}]}><Text style={{color:theme.ink,fontWeight:'800'}}>{t.retry}</Text></Pressable>}</View>:
   status==='loading'&&!items.length?<View style={styles.empty}><ActivityIndicator color={theme.muted}/><Text style={{color:theme.muted}}>{t.loading}</Text></View>:
   status==='ready'&&!items.length?<View style={[styles.empty,{backgroundColor:theme.card}]}><Ionicons name="megaphone-outline" size={26} color={theme.muted}/><Text style={[styles.stateText,{color:theme.text}]}>{t.empty}</Text></View>:
   <View>{items.map(x=><Pressable key={x.id} accessibilityRole="button" onPress={()=>setSelected(x)} style={[styles.item,{backgroundColor:theme.card}]}><View style={{flex:1,gap:7}}>{label(x.title,15)}<Text numberOfLines={2} style={{fontSize:12,lineHeight:19,color:theme.muted}}>{x.description}</Text><Text style={{fontSize:11,color:theme.muted}}>{x.city}</Text></View><Ionicons name="chevron-forward" size={18} color={theme.muted}/></Pressable>)}{more&&status==='ready'&&<Pressable accessibilityRole="button" onPress={()=>setOffset(n=>n+24)} style={[styles.more,{backgroundColor:theme.card}]}><Text style={{color:theme.text,fontWeight:'700'}}>{t.more}</Text></Pressable>}{status==='loading'&&<ActivityIndicator style={{margin:15}} color={theme.muted}/>}</View>}
 </View>;
}
const styles=StyleSheet.create({
 root:{paddingTop:18,paddingBottom:28},title:{fontSize:26,fontWeight:'800',letterSpacing:-.7},meta:{marginTop:6,fontSize:12,lineHeight:18},
 search:{minHeight:49,borderRadius:15,marginTop:18,flexDirection:'row',alignItems:'center',paddingHorizontal:14,gap:10},
 input:{fontSize:14,flex:1,paddingVertical:8},filters:{flexDirection:'row',flexWrap:'wrap',gap:7,marginTop:15,marginBottom:14},
 filter:{borderRadius:12,minHeight:35,paddingHorizontal:12,justifyContent:'center'},
 empty:{padding:22,marginTop:10,borderRadius:19,alignItems:'center',gap:12,minHeight:140,justifyContent:'center'},
 stateText:{fontSize:13,fontWeight:'700',textAlign:'center'},item:{padding:17,marginBottom:10,borderRadius:18,flexDirection:'row',alignItems:'center',gap:12},
 back:{minHeight:42,flexDirection:'row',alignItems:'center',gap:9,marginBottom:17},
 detail:{padding:21,borderRadius:19},description:{marginTop:20,fontSize:14,lineHeight:23},
 price:{marginTop:21,fontSize:20,fontWeight:'800'},action:{marginTop:20,minHeight:44,paddingHorizontal:20,alignSelf:'stretch',borderRadius:13,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},
 more:{minHeight:45,borderRadius:12,alignItems:'center',justifyContent:'center',marginTop:10}
});
