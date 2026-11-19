import React, {useEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Image, Pressable, SafeAreaView, StatusBar, StyleSheet, Text, useWindowDimensions, View, Platform} from 'react-native';
import BrandLogo from './BrandLogo';
import {LinearGradient} from 'expo-linear-gradient';
import {onboardingPhotos} from './OnboardingPhotos';

// First-install customer slides with authentic lifestyle photos and the exact SVG brand.
const translations={
  uz:{
    label:'BIR QADAM · XIZMATLAR',preview:'INTERFEYS NAMUNASI',explore:'XIZMATLARNI KASHF ETING',
    next:'Davom etish',start:'Boshlash',skip:'O‘tkazib yuborish',
    slides:[
      {title:'Hammasi bir joyda.',description:'Taksi, taom, do‘konlar va kundalik xizmatlar — bitta ilovada.',rows:['Taksi','Restoranlar','Do‘konlar']},
      {title:'Yo‘lga chiqish oson.',description:'Shahar ichida va viloyatlararo yo‘nalishlarni ko‘ring.',rows:['Shahar bo‘ylab','Viloyatlararo','Yo‘nalishlar']},
      {title:'Mazali taomlar yaqin.',description:'Restoran va kafelarni bir joyda ko‘rib chiqing.',rows:['Restoranlar','Kafelar','Milliy taomlar']},
      {title:'Kerakli do‘konni toping.',description:'Mahalliy do‘konlar, mahsulotlar va e’lonlarni qidiring.',rows:['Do‘konlar','Mahsulotlar','E’lonlar']},
      {title:'Xizmatlar yoningizda.',description:'Sartaroshlar, ustalar va boshqa mutaxassislarni toping.',rows:['Sartaroshxonalar','Ustalar','Ta’lim']},
      {title:'Sizga moslashtiring.',description:'O‘z hududingiz, tilingiz va ko‘rinishni tanlang.',rows:['O‘zbekcha · Русский · English','Hududni tanlash','Rang va rejim']},
    ],
  },
  ru:{
    label:'BIR QADAM · СЕРВИСЫ',preview:'ПРИМЕР ИНТЕРФЕЙСА',explore:'ОТКРЫВАЙТЕ СЕРВИСЫ',
    next:'Далее',start:'Начать',skip:'Пропустить',
    slides:[
      {title:'Всё нужное. В одном шаге.',description:'Такси, еда, магазины и повседневные услуги — в одном приложении.',rows:['Такси','Рестораны','Магазины']},
      {title:'Выбирайте свой маршрут.',description:'Поездки по городу и между регионами в удобном формате.',rows:['По городу','Межгород','Маршруты']},
      {title:'Рестораны и кафе рядом.',description:'Знакомьтесь с местами и предложениями рядом с вами.',rows:['Рестораны','Кафе','Национальная кухня']},
      {title:'Магазины под рукой.',description:'Находите местные магазины, товары и объявления.',rows:['Магазины','Товары','Объявления']},
      {title:'Нужные специалисты рядом.',description:'Парикмахеры, мастера, обучение и другие услуги.',rows:['Парикмахерские','Мастера','Образование']},
      {title:'Настройте под себя.',description:'Выберите регион, язык и удобное оформление.',rows:['O‘zbekcha · Русский · English','Выбор региона','Цвет и оформление']},
    ],
  },
  en:{
    label:'BIR QADAM · SERVICES',preview:'INTERFACE PREVIEW',explore:'EXPLORE SERVICES',
    next:'Next',start:'Get started',skip:'Skip',
    slides:[
      {title:'Everything in one place.',description:'Rides, food, shops and everyday services in a single app.',rows:['Taxi','Restaurants','Shops']},
      {title:'Find your route.',description:'Explore local rides and intercity travel options.',rows:['City rides','Intercity','Routes']},
      {title:'Restaurants and cafés nearby.',description:'Discover local places and dining offers.',rows:['Restaurants','Cafés','Local food']},
      {title:'Shops at your fingertips.',description:'Explore local shops, products and listings.',rows:['Shops','Products','Classifieds']},
      {title:'The right people nearby.',description:'Find barbers, home service pros, learning and other services.',rows:['Barbers','Home services','Education']},
      {title:'Make it yours.',description:'Choose your region, language and appearance.',rows:['O‘zbekcha · Русский · English','Choose a region','Colour and theme']},
    ],
  }
};
const TOTAL=6;
export default function FirstVisitIntro({language='uz',slide=0,onSlideChange,onFinish,onSettings,settingsSheet,settingsOpen=false,accent='#C8F31D'}){
  const t=translations[language]||translations.uz;
  const {width,height}=useWindowDimensions();
  const compact=width<375||height<700;
  const fade=useRef(new Animated.Value(1)).current;
  const swipeX=useRef(0);
  const [reduceMotion,setReduceMotion]=useState(false);
  const [brokenPhotos,setBrokenPhotos]=useState({});
  useEffect(()=>{
    let alive=true;
    AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(alive)setReduceMotion(Boolean(value))}).catch(()=>{});
    return()=>{alive=false};
  },[]);
  useEffect(()=>{
    if(reduceMotion){fade.setValue(1);return}
    fade.setValue(0);
    const running=Animated.timing(fade,{toValue:1,duration:290,useNativeDriver:true});
    running.start();
    return()=>running.stop();
  },[slide,fade,reduceMotion]);
  const data=t.slides[slide]||t.slides[0];
  useEffect(()=>{Image.prefetch(onboardingPhotos[(slide+1)%TOTAL]).catch(()=>{});},[slide]);
  return <View style={styles.screen}
   onTouchStart={e=>{swipeX.current=e.nativeEvent.pageX}}
   onTouchEnd={e=>{
    if(settingsOpen)return;
    const dx=e.nativeEvent.pageX-swipeX.current;
    if(Math.abs(dx)>55)onSlideChange(Math.max(0,Math.min(TOTAL-1,slide+(dx<0?1:-1))));
   }}>
   <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent/>
   <Animated.View style={[StyleSheet.absoluteFill,{opacity:fade}]} pointerEvents="none">
    {!brokenPhotos[slide]&&<Image source={{uri:onboardingPhotos[slide]}} style={StyleSheet.absoluteFillObject}
      resizeMode="cover" onError={()=>setBrokenPhotos(old=>({...old,[slide]:true}))}/>}
   </Animated.View>
   <LinearGradient style={StyleSheet.absoluteFillObject} pointerEvents="none"
    colors={['rgba(245,243,236,0.80)','rgba(245,243,236,0.00)','rgba(245,243,236,0.00)','rgba(245,243,236,0.93)','#F5F3EC']}
    locations={[0,0.18,0.52,0.79,1]}/>
   <SafeAreaView style={styles.safe}>
    <View style={[styles.header,{paddingTop:Platform.OS==='android'?(StatusBar.currentHeight||24)+14:20}]}>
     <BrandLogo width={compact?145:168}/>
     <Pressable accessibilityRole="button" accessibilityLabel={t.preview}
      onPress={onSettings} style={styles.settings}>
      <Text style={styles.settingsText}>{language.toUpperCase()} · ⚙</Text>
     </Pressable>
    </View>
    <View style={styles.space}/>
    <View style={[styles.footer,{paddingHorizontal:compact?23:28,paddingBottom:Platform.OS==='android'?24:14}]}>
     <View style={styles.badge}><Text style={styles.badgeText}>{t.label}</Text></View>
     <Text style={[styles.title,{fontSize:compact?31:38,lineHeight:compact?37:44}]}>{data.title}</Text>
     <Text style={styles.description}>{data.description}</Text>
     <View style={styles.progress} accessibilityLabel={(slide+1)+' / '+TOTAL}>
      {t.slides.map((_,i)=><Pressable key={i} onPress={()=>onSlideChange(i)} accessibilityRole="button" accessibilityLabel={(i+1)+' / '+TOTAL}
       style={[styles.dot,{width:i===slide?33:10,backgroundColor:i===slide?'#101014':'#D4D2CB'}]}/>)}
     </View>
     <View style={styles.controls}>
      <Pressable style={styles.skipButton} accessibilityRole="button" onPress={onFinish}>
       <Text style={styles.skipText}>{t.skip}</Text>
      </Pressable>
      <Pressable style={[styles.nextButton,{backgroundColor:accent}]} accessibilityRole="button" onPress={()=>slide===TOTAL-1?onFinish():onSlideChange(slide+1)}>
       <Text style={styles.nextText}>{slide===TOTAL-1?t.start:t.next}</Text>
       <Text style={styles.nextArrow}>→</Text>
      </Pressable>
     </View>
    </View>
   </SafeAreaView>
   {settingsSheet}
  </View>;
}
const styles=StyleSheet.create({
 screen:{flex:1,backgroundColor:'#F5F3EC'},
 safe:{flex:1},
 header:{paddingHorizontal:24,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12},
 settings:{backgroundColor:'rgba(245,243,236,0.90)',borderColor:'rgba(16,16,20,0.12)',borderWidth:1,borderRadius:13,paddingHorizontal:12,paddingVertical:9},
 settingsText:{color:'#101014',fontSize:12,fontWeight:'700'},
 space:{flex:1},
 footer:{paddingTop:14},
 badge:{alignSelf:'flex-start',backgroundColor:'rgba(245,243,236,.6)',borderColor:'rgba(16,16,20,.08)',borderWidth:1,borderRadius:40,paddingHorizontal:12,paddingVertical:8,marginBottom:11},
 badgeText:{fontSize:10,color:'#43443D',fontWeight:'800',letterSpacing:.6},
 title:{color:'#101014',fontWeight:'800',letterSpacing:-1.4,marginBottom:10},
 description:{fontSize:15,lineHeight:22,color:'#62635D',maxWidth:410},
 progress:{flexDirection:'row',justifyContent:'center',alignItems:'center',gap:8,marginTop:20,marginBottom:18},
 dot:{height:5,borderRadius:8},
 controls:{flexDirection:'row',gap:10,alignItems:'center'},
 skipButton:{minHeight:54,justifyContent:'center',alignItems:'center',borderRadius:14,paddingHorizontal:16,backgroundColor:'rgba(16,16,20,0.06)'},
 skipText:{color:'#53564F',fontWeight:'700',fontSize:13},
 nextButton:{minHeight:54,flex:1,justifyContent:'space-between',alignItems:'center',flexDirection:'row',borderRadius:14,paddingHorizontal:18},
 nextText:{color:'#101014',fontSize:16,fontWeight:'800'},
 nextArrow:{color:'#101014',fontSize:25}
});
