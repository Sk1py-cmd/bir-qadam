import React, {useEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Image, Pressable, SafeAreaView, StatusBar, StyleSheet, Text, useWindowDimensions, View} from 'react-native';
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
      {title:'Всё в одном месте.',description:'Такси, еда, магазины и повседневные услуги — в одном приложении.',rows:['Такси','Рестораны','Магазины']},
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
     if(Math.abs(dx)>55)onSlideChange((slide+(dx<0?1:-1)+TOTAL)%TOTAL);
   }}>
    <StatusBar barStyle="dark-content" backgroundColor="#F5F3EC"/>
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <BrandLogo width={compact?143:165}/>
        <Pressable accessibilityRole="button" accessibilityLabel="Settings" style={styles.settings} onPress={onSettings}>
          <Text style={styles.settingsText}>{language.toUpperCase()}  ·  ⚙</Text>
        </Pressable>
      </View>
      <View style={[styles.center,{paddingVertical:compact?10:16}]}>
        <Animated.View style={[styles.photoFrame,{opacity:fade,height:Math.min(compact?300:430,Math.max(185,height*(compact?.38:.46)))}]}>
          {!brokenPhotos[slide] && <Image source={{uri:onboardingPhotos[slide]}}
            style={StyleSheet.absoluteFillObject} resizeMode="cover"
            accessible={false}
            onError={()=>setBrokenPhotos(old=>({...old,[slide]:true}))} />}
          <LinearGradient colors={['rgba(8,10,12,.00)','rgba(8,10,12,.06)','rgba(8,10,12,.44)']}
            locations={[0,.5,1]} style={StyleSheet.absoluteFillObject} pointerEvents="none"/>
          <View style={styles.photoBottom}>
            <Text style={styles.photoCaption}>{t.explore}</Text>
            <View style={[styles.photoNumber,{backgroundColor:accent}]}>
              <Text style={styles.photoNumberText}>{String(slide+1).padStart(2,'0')} / 06</Text>
            </View>
          </View>
        </Animated.View>
      </View>
      <View style={[styles.footer,{paddingHorizontal:compact?22:27}]}>
        <Text style={styles.eyebrow}>{t.label}</Text>
        <Text style={[styles.headline,{fontSize:compact?28:35,lineHeight:compact?34:41}]}>{data.title}</Text>
        <Text style={[styles.description,{fontSize:compact?13:14}]}>{data.description}</Text>
        <View style={styles.progress} accessibilityLabel={(slide+1)+' / 6'}>
          {t.slides.map((_,i)=><Pressable key={i} accessibilityRole="button" accessibilityLabel={(i+1)+' / 6'} onPress={()=>onSlideChange(i)}
            style={[styles.progressSegment,{width:i===slide?26:12,backgroundColor:i===slide?'#101014':'#C8C8C1'}]}/>)}
        </View>
        <Pressable accessibilityRole="button" style={[styles.next,{backgroundColor:accent}]} onPress={()=>slide===TOTAL-1?onFinish():onSlideChange(slide+1)}>
          <Text style={styles.nextText}>{slide===TOTAL-1?t.start:t.next}</Text><Text style={styles.nextArrow}>→</Text>
        </Pressable>
        <View style={styles.bottom}>
          <Pressable accessibilityRole="button" onPress={onFinish} hitSlop={12}><Text style={styles.skip}>{t.skip}</Text></Pressable>
          <Text style={styles.credit}>BIR QADAM</Text>
        </View>
      </View>
    </SafeAreaView>
    {settingsSheet}
  </View>;
}
const styles=StyleSheet.create({
 screen:{flex:1,backgroundColor:'#F5F3EC'},safe:{flex:1},
 header:{paddingHorizontal:24,paddingTop:20,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
 settings:{paddingHorizontal:12,paddingVertical:10,backgroundColor:'#FFFFFF',borderColor:'#E1E0DA',borderWidth:1,borderRadius:12},
 settingsText:{fontSize:12,color:'#101014',fontWeight:'700'},
 center:{flex:1,justifyContent:'center',paddingHorizontal:18,minHeight:175},
 photoFrame:{backgroundColor:'#D9DBD5',borderRadius:22,width:'100%',maxWidth:480,alignSelf:'center',position:'relative',overflow:'hidden'},
 photoBottom:{position:'absolute',left:17,right:17,bottom:17,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12},
 photoCaption:{fontSize:11,fontWeight:'800',letterSpacing:.6,color:'#FFFFFF',flex:1},
 photoNumber:{borderRadius:10,paddingVertical:9,paddingHorizontal:11},
 photoNumberText:{color:'#101014',fontWeight:'800',fontSize:11},
 showcase:{backgroundColor:'#FFFFFF',borderRadius:22,borderColor:'#E8E7E0',borderWidth:1,width:'100%',maxWidth:420,alignSelf:'center',paddingHorizontal:19},
 showcaseHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
 caption:{fontSize:9,color:'#73776F',fontWeight:'800',letterSpacing:.6},
 badge:{height:34,width:34,alignItems:'center',justifyContent:'center',borderRadius:11},
 badgeText:{fontWeight:'900',color:'#101014',fontSize:11},
 previewTitle:{color:'#101014',fontWeight:'800',fontSize:12,marginTop:13,marginBottom:12,letterSpacing:.5},
 rows:{gap:7},
 row:{flexDirection:'row',alignItems:'center',paddingHorizontal:10,paddingVertical:8,gap:11,borderRadius:12,borderColor:'#EEEEE8',borderWidth:1,minHeight:45},
 rowNumber:{width:30,height:30,borderRadius:9,alignItems:'center',justifyContent:'center'},
 rowNumberText:{fontSize:12,fontWeight:'800',color:'#101014'},
 rowTitle:{flex:1,fontWeight:'600',fontSize:12,color:'#212322'},
 rowChevron:{fontSize:20,color:'#94968F'},
 showcaseFoot:{fontSize:9,fontWeight:'700',letterSpacing:1,textAlign:'right',color:'#93958F',marginTop:12},
 footer:{paddingTop:6,paddingBottom:10},
 eyebrow:{fontSize:10,letterSpacing:1.1,fontWeight:'800',color:'#74776C',marginBottom:11},
 headline:{fontWeight:'800',letterSpacing:-1.2,color:'#101014',marginBottom:10},
 description:{lineHeight:21,color:'#5D615A',minHeight:42,maxWidth:420},
 progress:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,marginVertical:17},
 progressSegment:{height:4,borderRadius:3},
 next:{height:52,borderRadius:14,paddingHorizontal:19,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
 nextText:{fontSize:16,fontWeight:'800',color:'#101014'},nextArrow:{fontSize:25,color:'#101014'},
 bottom:{minHeight:35,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
 skip:{fontSize:13,fontWeight:'700',color:'#646861'},credit:{fontSize:10,color:'#999A93'}
});
