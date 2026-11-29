import {redirect} from 'next/navigation';
import Link from 'next/link';
import type {CSSProperties} from 'react';
import {adminFromCookies,pool} from '../../lib/admin-server';
import {phoneOtpReady} from '../../lib/phone-otp';
import {telegramOidcReady} from '../../lib/telegram-oidc';
export const runtime='nodejs';
export const dynamic='force-dynamic';
type Row={name:string;ready:boolean;detail:string};
export default async function PartnerAuthSetupPage({searchParams}:{searchParams:Promise<{telegramProbe?:string}>}){
 const {telegramProbe}=await searchParams;
 const admin=await adminFromCookies().catch(()=>null);
 if(!admin)redirect('/admin/login');
 if(admin.role!=='super_admin')redirect('/admin');
 const portal=process.env.BQ_PARTNER_PORTAL_ENABLED==='true';
 const telegram=telegramOidcReady();
 const sms=phoneOtpReady();
 let schema=false;
 try{
  const r=await pool().query(`SELECT
   to_regclass('public.partner_sessions') IS NOT NULL AS sessions,
   to_regclass('public.auth_identities') IS NOT NULL AS identities,
   to_regclass('public.partner_tariff_terms') IS NOT NULL AS terms,
   to_regclass('public.partner_tariff_consents') IS NOT NULL AS consents,
   to_regclass('public.partner_tariff_renewal_proposals') IS NOT NULL AS renewals
   `);
  schema=Object.values(r.rows[0]||{}).every(v=>v===true);
 }catch{schema=false}
 const rows:Row[]=[
  {name:'Партнёрский кабинет / Hamkor kabineti',ready:portal,detail:'BQ_PARTNER_PORTAL_ENABLED=true после проверки входа владельца'},
  {name:'Telegram OIDC',ready:telegram,detail:'Client ID, Client Secret, BQ_TELEGRAM_STATE_SECRET и BQ_TELEGRAM_LOGIN_ENABLED=true'},
  {name:'SMS (резервный способ)',ready:sms,detail:'Twilio Verify и ограничение частоты OTP. Необязателен, если Telegram работает.'},
  {name:'Схема базы данных',ready:schema,detail:'Сессии, проверенные личности, тарифы, согласия и продления'}
 ];
 const ready=portal&&schema&&(telegram||sms);
 const probeReady=process.env.VERCEL_ENV==='preview'&&process.env.BQ_TELEGRAM_PROBE_ENABLED==='true'&&telegram;
 const callbackUrl=process.env.VERCEL_URL?'https://'+process.env.VERCEL_URL+'/api/auth/telegram/callback':'https://YOUR_PREVIEW_DOMAIN/api/auth/telegram/callback';
 const box:CSSProperties={border:'1px solid var(--border,#d9dfd6)',borderRadius:16,padding:'16px 18px',background:'var(--card,#fff)'};
 return <main style={{maxWidth:850,margin:'0 auto',padding:'26px 16px 70px',display:'grid',gap:18,color:'var(--foreground,inherit)'}}>
  <div style={{display:'grid',gap:5}}>
   <small style={{letterSpacing:2,fontWeight:800}}>BIR QADAM / SUPER ADMIN</small>
   <h1 style={{fontSize:28,letterSpacing:'-.7px',margin:0}}>Подключение входа партнёров</h1>
   <p style={{opacity:.75,margin:0}}>Проверка серверной конфигурации. Здесь нет паролей, ключей, пользовательских телефонов или токенов.</p>
  </div>
  <section style={box}>
   <strong style={{fontSize:17}}>{ready?'Конфигурация готова к проверке реальным владельцем':'Партнёрский вход ещё не готов'}</strong>
   <p style={{fontSize:13,opacity:.75}}>Зелёная конфигурация означает наличие параметров, но не гарантирует успешный внешний вход — финальная проверка с Telegram обязательна.</p>
   <div style={{display:'grid',gap:0}}>{rows.map((r,i)=><div key={i} style={{display:'flex',alignItems:'flex-start',gap:12,padding:'14px 0',borderTop:'1px solid var(--border,#e5e8e2)'}}>
    <span aria-label={r.ready?'Настроено':'Не настроено'} style={{width:9,height:9,borderRadius:'50%',flexShrink:0,marginTop:6,background:r.ready?'#4e9457':'#d29134'}}/>
    <div style={{display:'grid',gap:3}}><strong style={{fontSize:14}}>{r.name}</strong><small style={{opacity:.72,lineHeight:1.5}}>{r.detail}</small></div>
    <small style={{marginLeft:'auto',whiteSpace:'nowrap',fontWeight:750}}>{r.ready?'Настроено':'Не готово'}</small>
   </div>)}</div>
  </section>
  {probeReady&&<section style={box}>
   <h2 style={{fontSize:18,margin:'0 0 10px'}}>Проверка Telegram без открытия кабинета</h2>
   <p style={{fontSize:13,opacity:.8}}>Только для Super Admin в тестовой версии. Telegram подтвердит личность и номер телефона, а сайт проверит его привязку к действующему партнёру. Сессия партнёра, заказ или платёж не создаётся.</p>
   {telegramProbe&&<p role="status" style={{fontWeight:700,fontSize:14}}>{telegramProbe==='linked'?'Telegram подтверждён. Этот номер привязан к активному партнёру.':telegramProbe==='unlinked'?'Telegram подтверждён, но номер ещё не привязан к действующему партнёру в тестовой базе.':'Не удалось завершить проверку Telegram. Проверьте разрешённый Redirect URI и разрешение на передачу номера.'}</p>}
   <a href="/api/auth/telegram/start?role=partner&probe=1" style={{display:'inline-flex',padding:'12px 16px',background:'var(--accent,#c8f219)',color:'#172308',fontWeight:800,borderRadius:10,textDecoration:'none'}}>Проверить через Telegram</a>
  </section>}
  <section style={box}>
   <h2 style={{fontSize:18,margin:'0 0 12px'}}>Как подключить Telegram</h2>
   <ol style={{display:'grid',gap:11,paddingLeft:20,lineHeight:1.6,fontSize:14}}>
    <li>Откройте @BotFather → нужный бот → Login Widget. Зарегистрируйте разрешённый домен и точный адрес возврата.</li>
    <li>Для этой тестовой версии зарегистрируйте:
     <code style={{display:'block',overflowWrap:'anywhere',fontSize:12,marginTop:5}}>{callbackUrl}</code>
     Для постоянной работы используйте устойчивый домен, а не временный адрес сборки.</li>
    <li>Добавьте в Vercel Preview-переменные <code>TELEGRAM_OIDC_CLIENT_ID</code>, <code>TELEGRAM_OIDC_CLIENT_SECRET</code>, <code>BQ_TELEGRAM_STATE_SECRET</code> и <code>BQ_TELEGRAM_LOGIN_ENABLED=true</code>. Все секреты должны храниться только в Vercel.</li>
    <li>Убедитесь, что владелец уже зарегистрирован как партнёр с подтверждённым номером телефона. После тестов откройте кабинет через <code>BQ_PARTNER_PORTAL_ENABLED=true</code>.</li>
   </ol>
   <p style={{fontSize:13,opacity:.8}}>Telegram должен вернуть подтверждённый +998 номер, связанный с учётной записью владельца. Не создавайте тестовые коды обхода подтверждения.</p>
  </section>
  <div style={{display:'flex',gap:12,flexWrap:'wrap',alignItems:'center'}}>
   <Link href="/admin/partners" style={{padding:'11px 16px',borderRadius:10,background:'var(--accent,#c8f219)',color:'var(--accent-on,#14210c)',textDecoration:'none',fontWeight:700}}>Партнёры</Link>
   <Link href="/phone-login?role=partner">Посмотреть страницу входа</Link>
  </div>
 </main>;
}
