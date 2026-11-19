import React, {useEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Image, Pressable, SafeAreaView, StatusBar, StyleSheet, Text, useWindowDimensions, View, Platform} from 'react-native';
import BrandLogo from './BrandLogo';
import {LinearGradient} from 'expo-linear-gradient';
import {onboardingPhotos} from './OnboardingPhotos';

// First-install customer slides with authentic lifestyle photos and the exact SVG brand.
const translations={
  "uz": {
    "next": "Davom etish",
    "start": "Boshlash",
    "skip": "O‘tkazib yuborish",
    "settings": "Sozlamalar",
    "slides": [
      {
        "title": "Hammasi. Bir qadamda.",
        "description": "Taksi, taom, do‘konlar va xizmatlar — bitta ilovada."
      },
      {
        "title": "Shahar bo‘ylab sayohatlar.",
        "description": "Taksi va kerakli yo‘nalishlarni oson toping."
      },
      {
        "title": "Restoranlar va do‘konlar.",
        "description": "Taomlarni tanlang va kerakli mahsulotlarni toping."
      },
      {
        "title": "BIR QADAM bilan boshlang.",
        "description": "Kerakli xizmatni tanlang va har kuni foydalaning."
      }
    ]
  },
  "ru": {
    "next": "Далее",
    "start": "Начать",
    "skip": "Пропустить",
    "settings": "Настройки",
    "slides": [
      {
        "title": "Всё нужное. В одном шаге.",
        "description": "Такси, еда, магазины и услуги — в одном приложении."
      },
      {
        "title": "Поездки по городу.",
        "description": "Находите такси и маршруты рядом с вами."
      },
      {
        "title": "Рестораны и магазины.",
        "description": "Выбирайте еду и находите нужные товары."
      },
      {
        "title": "Начните с BIR QADAM.",
        "description": "Откройте нужный сервис и пользуйтесь каждый день."
      }
    ]
  },
  "en": {
    "next": "Next",
    "start": "Get started",
    "skip": "Skip",
    "settings": "Settings",
    "slides": [
      {
        "title": "Everything. One step away.",
        "description": "Rides, food, shops and everyday services in one app."
      },
      {
        "title": "Rides around town.",
        "description": "Explore nearby taxi and route options."
      },
      {
        "title": "Restaurants and shops.",
        "description": "Discover food and find what you need."
      },
      {
        "title": "Get started with BIR QADAM.",
        "description": "Choose a service and make everyday life easier."
      }
    ]
  }
};
const TOTAL=4;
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
  return <View style={styles.screen}
   onTouchStart={e=>{swipeX.current=e.nativeEvent.pageX}}
   onTouchEnd={e=>{
    if(settingsOpen)return;
    const dx=e.nativeEvent.pageX-swipeX.current;
    if(Math.abs(dx)>55)onSlideChange(Math.max(0,Math.min(TOTAL-1,slide+(dx<0?1:-1))));
   }}>
   <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent/>
   <Animated.View style={[StyleSheet.absoluteFill,{opacity:fade}]} pointerEvents="none">
    {!brokenPhotos[slide]&&<Image source={onboardingPhotos[slide]} style={StyleSheet.absoluteFillObject}
      resizeMode="cover" onError={()=>setBrokenPhotos(old=>({...old,[slide]:true}))}/>}
   </Animated.View>
   <LinearGradient style={StyleSheet.absoluteFillObject} pointerEvents="none"
    colors={['rgba(245,243,236,0.80)','rgba(245,243,236,0.00)','rgba(245,243,236,0.00)','rgba(245,243,236,0.93)','#F5F3EC']}
    locations={[0,0.18,0.52,0.79,1]}/>
   <SafeAreaView style={styles.safe}>
    <View style={[styles.header,{paddingTop:Platform.OS==='android'?(StatusBar.currentHeight||24)+14:20}]}>
     <BrandLogo width={compact?145:168}/>
     <Pressable accessibilityRole="button" accessibilityLabel={t.settings}
      onPress={onSettings} style={styles.settings}>
      <Text style={styles.settingsText}>{language.toUpperCase()} · ⚙</Text>
     </Pressable>
    </View>
    <View style={styles.space}/>
    <View style={[styles.footer,{paddingHorizontal:compact?23:28,paddingBottom:Platform.OS==='android'?24:14}]}>
     <Text style={[styles.title,{fontSize:compact?31:38,lineHeight:compact?37:44}]}>{data.title}</Text>
     <Text style={styles.description}>{data.description}</Text>
     <View style={styles.progress} accessibilityLabel={(slide+1)+' / '+TOTAL}>
      {t.slides.map((_,i)=><Pressable key={i} onPress={()=>onSlideChange(i)} accessibilityRole="button" accessibilityLabel={(i+1)+' / '+TOTAL}
       style={[styles.dot,{width:i===slide?33:10,backgroundColor:i===slide?'#101014':'#D4D2CB'}]}/>)}
     </View>
     <View style={styles.controls}>
      <Pressable style={[styles.nextButton,{backgroundColor:accent}]} accessibilityRole="button" onPress={()=>slide===TOTAL-1?onFinish():onSlideChange(slide+1)}>
       <Text style={styles.nextText}>{slide===TOTAL-1?t.start:t.next}</Text>
       <Text style={styles.nextArrow}>→</Text>
      </Pressable>
     </View>
     <Pressable style={styles.skipLink} accessibilityRole="button" onPress={onFinish}><Text style={styles.skipText}>{t.skip}</Text></Pressable>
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
 skipLink:{minHeight:38,justifyContent:'center',alignItems:'center',marginTop:9},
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
 nextButton:{minHeight:54,flex:1,justifyContent:'space-between',alignItems:'center',flexDirection:'row',borderRadius:17,paddingHorizontal:20},
 nextText:{color:'#101014',fontSize:16,fontWeight:'800'},
 nextArrow:{color:'#101014',fontSize:25}
});
