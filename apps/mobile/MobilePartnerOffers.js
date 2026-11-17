// Native public partner offers and local-only order preview.
// Reads only approved offers from staging/public API. No real orders, payments or credential storage.
import React,{useEffect,useMemo,useState} from 'react';
import {ActivityIndicator,Image,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';

const baseUrl=(process.env.EXPO_PUBLIC_BIR_QADAM_WEB_URL||'').trim().replace(/\/+$/,'');
const allowedUrl=/^https:\/\/[^/]+$/i.test(baseUrl)||/^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/i.test(baseUrl);
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const words={
 ru:{offers:'Предложения партнёра',empty:'У партнёра пока нет опубликованных предложений',loading:'Загрузка предложений…',
  unavailable:'Предложения пока недоступны',retry:'Повторить',quantity:'Количество',calculate:'Рассчитать стоимость',
  select:'Выберите хотя бы один товар',subtotal:'Стоимость товаров',estimate:'Расчёт без создания заказа',
  delivery:'Доставка не включена в стоимость',notOrdered:'Это только предварительный расчёт. Настоящие заказы пока отключены.',
  details:'Подготовить данные доставки',name:'Имя и фамилия',phone:'Номер телефона',address:'Адрес доставки',
  note:'Комментарий (необязательно)',review:'Проверить данные',edit:'Изменить',validation:'Введите имя, номер +998 и полный адрес.',
  draft:'Черновик заказа',private:'Контактные данные не отправляются на сервер и не сохраняются.',
  back:'Вернуться к товарам',currency:'сум',more:'Показаны первые 20 предложений'},
 uz:{offers:'Hamkor takliflari',empty:'Hamkorda hozircha e’lon qilingan takliflar yo‘q',loading:'Takliflar yuklanmoqda…',
  unavailable:'Takliflarni olish imkonsiz',retry:'Qayta urinish',quantity:'Miqdor',calculate:'Narxni hisoblash',
  select:'Kamida bitta mahsulot tanlang',subtotal:'Mahsulotlar narxi',estimate:'Buyurtmasiz dastlabki hisob',
  delivery:'Yetkazib berish narxi kiritilmagan',notOrdered:'Bu faqat hisob-kitob. Hozircha haqiqiy buyurtma yaratilmaydi.',
  details:'Yetkazib berish ma’lumotlarini tayyorlash',name:'Ism va familiya',phone:'Telefon raqami',address:'Yetkazib berish manzili',
  note:'Izoh (ixtiyoriy)',review:'Ma’lumotlarni tekshirish',edit:'Tahrirlash',validation:'Ism, +998 telefon va to‘liq manzilni kiriting.',
  draft:'Buyurtma loyihasi',private:'Kontakt ma’lumotlari serverga yuborilmaydi va saqlanmaydi.',
  back:'Mahsulotlarga qaytish',currency:'so‘m',more:'Dastlabki 20 ta taklif ko‘rsatilgan'},
 en:{offers:'Partner offers',empty:'No offers have been published yet',loading:'Loading offers…',
  unavailable:'Offers are temporarily unavailable',retry:'Retry',quantity:'Quantity',calculate:'Calculate subtotal',
  select:'Select at least one item',subtotal:'Items subtotal',estimate:'Estimate only, no order is placed',
  delivery:'Delivery fee is not included',notOrdered:'This is only an estimate. Real checkout is not available yet.',
  details:'Prepare delivery details',name:'Full name',phone:'Phone number',address:'Delivery address',
  note:'Note (optional)',review:'Review details',edit:'Edit',validation:'Enter your name, +998 phone and full address.',
  draft:'Order draft',private:'Contact details are not transmitted to or stored on the server.',
  back:'Back to offers',currency:'UZS',more:'Showing the first 20 offers'}
};
const fmt=(value,locale)=>new Intl.NumberFormat(locale==='ru'?'ru-RU':locale==='uz'?'uz-UZ':'en-US').format(Number(value));

export default function MobilePartnerOffers({partnerId,locale='uz',theme}){
 const t=words[locale]||words.uz;
 const [offers,setOffers]=useState([]);
 const [state,setState]=useState('loading');
 const [reload,setReload]=useState(0);
 const [quantities,setQuantities]=useState({});
 const [quote,setQuote]=useState(null);
 const [error,setError]=useState('');
 const [quoting,setQuoting]=useState(false);
 const [step,setStep]=useState('offers');
 const [name,setName]=useState(''),[phone,setPhone]=useState(''),[address,setAddress]=useState(''),[note,setNote]=useState('');
 const [formError,setFormError]=useState(false);

 useEffect(()=>{
  const ac=new AbortController();
  setOffers([]);setQuantities({});setQuote(null);setStep('offers');setError('');
  if(!allowedUrl||!uuid.test(partnerId)){setState('error');return()=>ac.abort();}
  setState('loading');
  fetch(baseUrl+'/api/market/partners/'+encodeURIComponent(partnerId),{signal:ac.signal,headers:{Accept:'application/json'}})
   .then(async r=>{if(!r.ok)throw Error('invalid_partner');return r.json()})
   .then(data=>{
    if(ac.signal.aborted)return;
    if(data.partner?.id?.toLowerCase()!==partnerId.toLowerCase()||!Array.isArray(data.offers))throw Error('invalid_data');
    const published=data.offers.filter(o=>o&&uuid.test(o.id)&&typeof o.title==='string'
      &&typeof o.price==='string'&&/^(0|[1-9]\d*)$/.test(o.price));
    setOffers(published.slice(0,20));setState('ready');
   }).catch(()=>{if(!ac.signal.aborted)setState('error');});
  return()=>ac.abort();
 },[partnerId,reload]);

 const chosen=useMemo(()=>offers.filter(o=>quantities[o.id]>0).map(o=>({offerId:o.id,quantity:quantities[o.id]})),[offers,quantities]);
 const setQuantity=(id,delta)=>{
  setQuantities(previous=>({...previous,[id]:Math.max(0,Math.min(20,(previous[id]||0)+delta))}));
  setQuote(null);setStep('offers');setError('');
 };
 const calculate=async()=>{
  if(!chosen.length){setError(t.select);return;}
  if(quoting||!allowedUrl)return;
  setError('');setQuoting(true);
  try{
   const result=await fetch(baseUrl+'/api/checkout/offer-quote',{
    method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
    body:JSON.stringify({partnerId,items:chosen})
   });
   if(!result.ok)throw Error('not_available');
   const data=await result.json();
   if(data.orderCreated!==false||data.status!=='estimate_only'||data.partnerId!==partnerId
      ||!Array.isArray(data.items)||data.items.length!==chosen.length
      ||typeof data.subtotalUzs!=='string'||!/^(0|[1-9]\d*)$/.test(data.subtotalUzs)
      ||!chosen.every((item,index)=>data.items[index]?.offerId===item.offerId
          &&data.items[index]?.quantity===item.quantity))throw Error('invalid_quote');
   setQuote(data);setStep('details');
  }catch{setError(t.unavailable);}finally{setQuoting(false);}
 };
 const review=()=>{
  if(name.trim().length<2||name.trim().length>80||!/^\+998\d{9}$/.test(phone.replace(/[\s()-]/g,''))
   ||address.trim().length<10||address.trim().length>240||note.trim().length>400){
    setFormError(true);return;
  }
  setFormError(false);setStep('review');
 };
 if(state==='loading')return <View style={[styles.state,{backgroundColor:theme.card}]}><ActivityIndicator color={theme.muted}/><Text style={{color:theme.muted}}>{t.loading}</Text></View>;
 if(state==='error')return <View style={[styles.state,{backgroundColor:theme.card}]}>
  <Ionicons name="cloud-offline-outline" size={24} color={theme.muted}/>
  <Text style={{color:theme.text,fontWeight:'700'}}>{t.unavailable}</Text>
  <Pressable accessibilityRole="button" onPress={()=>setReload(x=>x+1)} style={[styles.action,{backgroundColor:theme.accent}]}>
   <Ionicons name="refresh-outline" color={theme.ink} size={16}/><Text style={{color:theme.ink,fontWeight:'800'}}>{t.retry}</Text>
  </Pressable></View>;
 return <View style={styles.container}>
  <View style={styles.heading}><Ionicons name="bag-outline" size={20} color={theme.text}/>
   <Text style={[styles.title,{color:theme.text}]}>{t.offers}</Text></View>
  {offers.length===0?<Text style={[styles.muted,{color:theme.muted}]}>{t.empty}</Text>:
  step==='offers'?<View>
    {offers.map(o=><View key={o.id} style={[styles.offer,{backgroundColor:theme.card}]}>
      {o.photoUrl && <Image resizeMode="cover" accessibilityLabel={o.title} style={{width:54,height:54,borderRadius:10}} source={{uri:o.photoUrl.startsWith('/api/market/')?baseUrl+o.photoUrl:o.photoUrl}}/>}
      <View style={{flex:1,gap:5}}>
       <Text style={[styles.itemName,{color:theme.text}]}>{o.title}</Text>
       {!!o.description&&<Text numberOfLines={2} style={[styles.muted,{color:theme.muted}]}>{o.description}</Text>}
       <Text style={[styles.price,{color:theme.text}]}>{fmt(o.price,locale)} {t.currency}</Text>
      </View>
      <View style={styles.controls}>
       <Pressable accessibilityRole="button" accessibilityLabel={t.quantity+' -'}
        onPress={()=>setQuantity(o.id,-1)} disabled={!quantities[o.id]} style={[styles.qty,{backgroundColor:theme.soft}]}>
        <Ionicons name="remove" color={theme.text} size={18}/></Pressable>
       <Text style={[styles.qtyValue,{color:theme.text}]}>{quantities[o.id]||0}</Text>
       <Pressable accessibilityRole="button" accessibilityLabel={t.quantity+' +'}
        onPress={()=>setQuantity(o.id,1)} disabled={quantities[o.id]>=20} style={[styles.qty,{backgroundColor:theme.soft}]}>
        <Ionicons name="add" color={theme.text} size={18}/></Pressable>
      </View>
    </View>)}
    <Text style={[styles.muted,{color:theme.muted}]}>{t.more}</Text>
    {!!error&&<Text style={styles.error} accessibilityRole="alert">{error}</Text>}
    <Pressable accessibilityRole="button" disabled={!chosen.length||quoting} onPress={calculate}
      style={[styles.action,{backgroundColor:theme.accent,opacity:(!chosen.length||quoting)?0.5:1}]}>
      {quoting?<ActivityIndicator color={theme.ink}/>:<Ionicons name="calculator-outline" size={18} color={theme.ink}/>}
      <Text style={[styles.buttonText,{color:theme.ink}]}>{t.calculate}</Text></Pressable>
    <Text style={[styles.notice,{color:theme.muted}]}>{t.notOrdered}</Text>
   </View>:
   quote&&step==='details'?<View style={styles.form}>
    <Text style={[styles.price,{color:theme.text}]}>{t.subtotal}: {fmt(quote.subtotalUzs,locale)} {t.currency}</Text>
    <Text style={[styles.muted,{color:theme.muted}]}>{t.delivery}</Text>
    {[[name,setName,t.name,'name'],[phone,setPhone,t.phone,'tel'],[address,setAddress,t.address,'street-address'],[note,setNote,t.note,'off']].map(([value,setValue,label,completion],i)=>
      <View key={i} style={styles.field}>
       <Text style={[styles.fieldLabel,{color:theme.text}]}>{label}</Text>
       <TextInput value={value} onChangeText={v=>{setValue(v);setFormError(false)}} style={[styles.fieldInput,{color:theme.text,backgroundColor:theme.card}]}
        placeholder={label} placeholderTextColor={theme.muted} maxLength={[80,24,240,400][i]}
        autoComplete={completion==='off'?'off':completion} keyboardType={i===1?'phone-pad':'default'} multiline={i>1}/>
      </View>)}
    {formError&&<Text style={styles.error}>{t.validation}</Text>}
    <Pressable accessibilityRole="button" onPress={review} style={[styles.action,{backgroundColor:theme.accent}]}>
      <Text style={[styles.buttonText,{color:theme.ink}]}>{t.review}</Text><Ionicons name="arrow-forward" color={theme.ink} size={18}/>
    </Pressable>
    <Text style={[styles.notice,{color:theme.muted}]}>{t.private}</Text>
    <Pressable accessibilityRole="button" onPress={()=>setStep('offers')} style={styles.backButton}>
      <Ionicons name="arrow-back" size={16} color={theme.muted}/><Text style={{color:theme.muted}}>{t.back}</Text>
    </Pressable>
   </View>:
   quote&&<View style={[styles.review,{backgroundColor:theme.card}]}>
     <View style={styles.heading}><Ionicons name="document-text-outline" size={20} color={theme.text}/>
      <Text style={[styles.title,{color:theme.text}]}>{t.draft}</Text></View>
     <Text style={{color:theme.text,fontWeight:'700'}}>{name.trim()}</Text>
     <Text style={[styles.muted,{color:theme.muted}]}>{phone.trim()}</Text>
     <Text style={[styles.muted,{color:theme.muted}]}>{address.trim()}</Text>
     {!!note.trim()&&<Text style={[styles.muted,{color:theme.muted}]}>{note.trim()}</Text>}
     <View style={styles.line}/>
     {quote.items.map(o=><View key={o.offerId} style={styles.summaryRow}>
       <Text style={[styles.muted,{color:theme.muted,flex:1}]}>{o.name} × {o.quantity}</Text>
       <Text style={{color:theme.text,fontWeight:'700'}}>{fmt(o.lineSubtotalUzs,locale)} {t.currency}</Text>
      </View>)}
     <Text style={[styles.price,{color:theme.text}]}>{t.subtotal}: {fmt(quote.subtotalUzs,locale)} {t.currency}</Text>
     <Text style={[styles.notice,{color:theme.muted}]}>{t.estimate}. {t.notOrdered}</Text>
     <Text style={[styles.notice,{color:theme.muted}]}>{t.private}</Text>
     <Pressable accessibilityRole="button" onPress={()=>setStep('details')} style={[styles.backButton,{marginTop:8}]}>
       <Ionicons name="create-outline" color={theme.muted} size={18}/><Text style={{color:theme.muted,fontWeight:'700'}}>{t.edit}</Text>
     </Pressable>
   </View>}
 </View>;
}

const styles=StyleSheet.create({
 container:{marginTop:21,gap:11},heading:{flexDirection:'row',alignItems:'center',gap:9,marginBottom:8},
 title:{fontSize:17,fontWeight:'800',letterSpacing:-.3},
 state:{padding:23,borderRadius:17,marginTop:22,alignItems:'center',gap:10},
 muted:{fontSize:12,lineHeight:19},offer:{borderRadius:17,padding:14,marginBottom:9,flexDirection:'row',gap:10,alignItems:'center'},
 itemName:{fontSize:14,fontWeight:'760'},price:{fontSize:15,fontWeight:'800',marginTop:4},
 controls:{flexDirection:'row',gap:5,alignItems:'center'},qty:{width:31,height:32,justifyContent:'center',alignItems:'center',borderRadius:9},
 qtyValue:{minWidth:16,textAlign:'center',fontWeight:'800',fontSize:13},
 action:{minHeight:46,borderRadius:13,flexDirection:'row',justifyContent:'center',alignItems:'center',gap:9,marginTop:15,paddingHorizontal:14},
 buttonText:{fontSize:13,fontWeight:'800'},notice:{fontSize:11,lineHeight:18,marginTop:9,textAlign:'center'},
 error:{fontSize:12,color:'#B33A36',marginTop:9},
 form:{gap:11},field:{gap:5},fieldLabel:{fontSize:12,fontWeight:'700'},
 fieldInput:{minHeight:46,borderRadius:13,paddingHorizontal:13,paddingVertical:12,fontSize:13,textAlignVertical:'top'},
 backButton:{minHeight:42,justifyContent:'center',alignItems:'center',flexDirection:'row',gap:8,marginTop:7},
 review:{padding:17,borderRadius:18,gap:9},line:{height:1,backgroundColor:'#DEDFD9',marginVertical:5},
 summaryRow:{flexDirection:'row',gap:12,alignItems:'center',justifyContent:'space-between'}
});
