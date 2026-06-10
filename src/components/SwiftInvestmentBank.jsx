import { useState, useRef } from "react";

/* ─────────────────────────────────────────────
   THEME
───────────────────────────────────────────── */


const T = {
  navy:    "#001A57",
  navyMid: "#002880",
  navyLt:  "#0038A8",
  blue:    "#0052CC",
  blueLt:  "#1A6FE8",
  silver:  "#B8C4D8",
  silverLt:"#D6E0EE",
  gold:    "#C9A84C",
  goldLt:  "#E8C96A",
  white:   "#FFFFFF",
  offWhite:"#F4F7FC",
  surface: "#EEF2FA",
  card:    "#FFFFFF",
  border:  "#DDE4F0",
  text:    "#0A1628",
  textMd:  "#3D4F6E",
  textSm:  "#6B7A99",
  green:   "#0E7C4A",
  greenLt: "#E6F9F0",
  red:     "#C0392B",
  redLt:   "#FEF0EF",
  amber:   "#B45309",
  amberLt: "#FEF3CD",
};

/* ─────────────────────────────────────────────
   STATIC DATA  (will be updated by state)
───────────────────────────────────────────── */
const SAVED_PAYEES = [
  { id:1, name:"Morgan Blackwell", bank:"Chase Bank",    acct:"••••7821", routing:"021000021", avatar:"MB", color:"#1A6FE8" },
  { id:2, name:"Diana Rothschild", bank:"Goldman Sachs", acct:"••••4432", routing:"026009593", avatar:"DR", color:"#0E7C4A" },
  { id:3, name:"James Kensington", bank:"Bank of America",acct:"••••9901",routing:"026009593", avatar:"JK", color:"#7B2FBE" },
  { id:4, name:"Sophie Laurent",   bank:"Wells Fargo",   acct:"••••5566", routing:"121042882", avatar:"SL", color:"#C9A84C" },
];

const INIT_TXN = [
  { id:1,  desc:"Wired Funds – Morgan Blackwell",   date:"Jun 05, 2026", amt: 150000,  type:"credit", cat:"Wire Transfer" },
  { id:2,  desc:"Ritz-Carlton Residences",          date:"Jun 04, 2026", amt:-18420,   type:"debit",  cat:"Travel" },
  { id:3,  desc:"SIB Investment Dividend",          date:"Jun 03, 2026", amt: 42800,   type:"credit", cat:"Investment" },
  { id:4,  desc:"Bloomberg Terminal – Annual",      date:"Jun 02, 2026", amt:-24000,   type:"debit",  cat:"Subscriptions" },
  { id:5,  desc:"Real Estate Escrow Receipt",       date:"Jun 01, 2026", amt: 500000,  type:"credit", cat:"Income" },
  { id:6,  desc:"Gulfstream Charter – NYC→LDN",    date:"May 30, 2026", amt:-89500,   type:"debit",  cat:"Travel" },
  { id:7,  desc:"Christie's Auction House",         date:"May 29, 2026", amt:-215000,  type:"debit",  cat:"Shopping" },
  { id:8,  desc:"Bond Portfolio Coupon",            date:"May 28, 2026", amt: 31250,   type:"credit", cat:"Investment" },
  { id:9,  desc:"SIB Wealth Management Fee",        date:"May 27, 2026", amt:-3500,    type:"debit",  cat:"Fees" },
  { id:10, desc:"Wire Transfer – Diana Rothschild", date:"May 26, 2026", amt: 75000,   type:"credit", cat:"Wire Transfer" },
];

const fmtUSD = (n) => Math.abs(n).toLocaleString("en-US",{style:"currency",currency:"USD"});
const fmtDate = () => new Date().toLocaleString("en-US",{dateStyle:"medium",timeStyle:"short"});

function genOTP() { return Math.floor(100000+Math.random()*900000).toString(); }

const CAT_ICO = {
  "Wire Transfer":"⚡","Travel":"✈️","Investment":"📊","Subscriptions":"📋",
  "Income":"💰","Shopping":"🛍️","Fees":"🏦","Transfer":"💸",
};

/* ─────────────────────────────────────────────
   AVATAR  (initials chip)
───────────────────────────────────────────── */
function Av({ initials, color, size=40 }) {
  return (
    <div style={{width:size,height:size,borderRadius:"50%",background:color||T.navyMid,
      display:"flex",alignItems:"center",justifyContent:"center",
      color:"#fff",fontSize:size*0.34,fontWeight:700,flexShrink:0,fontFamily:"'DM Sans',sans-serif",letterSpacing:0.5}}>
      {initials}
    </div>
  );
}

/* ─────────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────────── */
export default function SwiftInvestmentBank() {

  /* ── Auth ── */
  const [screen, setScreen] = useState("login"); // login | app
  const [loginEmail, setLoginEmail]   = useState("");
  const [loginPass,  setLoginPass]    = useState("");
  const [showPass,   setShowPass]     = useState(false);
  const [loginErr,   setLoginErr]     = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  /* ── App ── */
  const [tab, setTab]               = useState("dashboard");
  const [balance, setBalance]       = useState(8_247_391.55);
  const [showBal, setShowBal]       = useState(true);
  const [txns, setTxns]             = useState(INIT_TXN);
  const [toast, setToast]           = useState(null);

  /* ── Transfer ── */
  const [txStep, setTxStep]         = useState(0); // 0 form, 1 review, 2 otp, 3 success, 4 support
  const [recipientMode, setRecipientMode] = useState("saved"); // saved | new
  const [selPayee, setSelPayee]     = useState(null);
  const [newAcct, setNewAcct]       = useState({ name:"", bank:"", routing:"", account:"", note:"" });
  const [txAmt, setTxAmt]           = useState("");
  const [txNote, setTxNote]         = useState("");
  const [txErr, setTxErr]           = useState("");
  const [otp, setOtp]               = useState(["","","","","",""]);
  const [genOtp, setGenOtp]         = useState("");
  const [otpErr, setOtpErr]         = useState("");
  const [otpTimer, setOtpTimer]     = useState(0);
  const [smsShow, setSmsShow]       = useState(false);
  const [verifying, setVerifying]   = useState(false);
  const timerRef = useRef(null);
  const otpRefs  = useRef([]);

  const showToast = (msg, type="info") => {
    setToast({msg,type});
    setTimeout(()=>setToast(null), 4500);
  };

  const startTimer = () => {
    setOtpTimer(300);
    if(timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(()=>
      setOtpTimer(t=>{ if(t<=1){clearInterval(timerRef.current);return 0;} return t-1; })
    ,1000);
  };
  const fmtTimer = s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;

  /* ── Login ── */
  const handleLogin = () => {
    if(!loginEmail || !loginPass){ setLoginErr("Please enter your credentials."); return; }
    setLoginLoading(true);
    setTimeout(()=>{
      setLoginLoading(false);
      setScreen("app"); setTab("dashboard");
    }, 1800);
  };

  /* ── Transfer helpers ── */
  const resetTransfer = () => {
    setTxStep(0); setSelPayee(null); setNewAcct({name:"",bank:"",routing:"",account:"",note:""});
    setTxAmt(""); setTxNote(""); setTxErr(""); setOtp(["","","","","",""]);
    setOtpErr(""); setRecipientMode("saved");
  };

  const handleReview = () => {
    const amt = parseFloat(txAmt);
    if(recipientMode==="saved" && !selPayee) return setTxErr("Select a saved payee.");
    if(recipientMode==="new"){
      // NEW ACCOUNT → contact support
      if(!newAcct.name||!newAcct.bank||!newAcct.routing||!newAcct.account)
        return setTxErr("Please complete all recipient fields.");
      setTxErr(""); setTxStep(4); return;
    }
    if(!amt||amt<=0) return setTxErr("Enter a valid amount.");
    if(amt>balance)  return setTxErr("Insufficient funds.");
    if(amt>5000000)  return setTxErr("Single transfer limit: $5,000,000.");
    setTxErr(""); setTxStep(1);
  };

  const handleSendOTP = () => {
    const code = genOTP();
    setGenOtp(code); setOtp(["","","","","",""]); setOtpErr("");
    setTxStep(2); startTimer();
    setTimeout(()=>setSmsShow(true), 350);
    setTimeout(()=>setSmsShow(false), 11000);
  };

  const handleOtpInput = (v,i) => {
    if(!/^\d*$/.test(v)) return;
    const next=[...otp]; next[i]=v.slice(-1); setOtp(next);
    if(v && i<5) otpRefs.current[i+1]?.focus();
  };

  const handleOtpKey = (e,i) => {
    if(e.key==="Backspace"&&!otp[i]&&i>0) otpRefs.current[i-1]?.focus();
  };

  const handleVerify = () => {
    const entered = otp.join("");
    if(entered.length<6) return setOtpErr("Enter the complete 6-digit code.");
    setVerifying(true);
    setTimeout(()=>{
      if(entered===genOtp){
        const amt = parseFloat(txAmt);
        setBalance(b=>b-amt);
        setTxns(prev=>[{
          id:Date.now(), desc:`Wire to ${selPayee.name}`,
          date: new Date().toLocaleDateString("en-US",{month:"short",day:"2-digit",year:"numeric"}),
          amt:-amt, type:"debit", cat:"Wire Transfer",
        },...prev]);
        setOtpErr(""); setTxStep(3); clearInterval(timerRef.current);
        showToast("Transfer completed successfully!","success");
      } else {
        setOtpErr("Incorrect code. Please verify and try again.");
      }
      setVerifying(false);
    }, 1900);
  };

  /* ─────── CSS ─────── */
  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@300;400;500;600;700&display=swap');
    *{box-sizing:border-box;margin:0;padding:0;}
    body{font-family:'DM Sans',sans-serif;}
    @keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
    @keyframes fadeIn{from{opacity:0}to{opacity:1}}
    @keyframes slideDown{from{opacity:0;transform:translateX(-50%) translateY(-20px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
    @keyframes spin{to{transform:rotate(360deg)}}
    @keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}
    @keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
    @keyframes scaleIn{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:scale(1)}}
    @keyframes floatUp{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
    .sib-btn-primary{background:linear-gradient(135deg,${T.navy},${T.navyMid},${T.blue});color:#fff;border:none;border-radius:10px;padding:14px 20px;font-size:14px;font-weight:600;cursor:pointer;font-family:'DM Sans',sans-serif;transition:all .2s;box-shadow:0 4px 16px rgba(0,40,128,.35);}
    .sib-btn-primary:hover{transform:translateY(-1px);box-shadow:0 8px 24px rgba(0,40,128,.45);}
    .sib-btn-ghost{background:#fff;color:${T.navyMid};border:1.5px solid ${T.border};border-radius:10px;padding:14px 20px;font-size:14px;font-weight:600;cursor:pointer;font-family:'DM Sans',sans-serif;transition:all .2s;}
    .sib-btn-ghost:hover{border-color:${T.navyMid};background:${T.offWhite};}
    .sib-input{width:100%;padding:13px 16px;border:1.5px solid ${T.border};border-radius:10px;font-size:14px;outline:none;font-family:'DM Sans',sans-serif;color:${T.text};background:#fafcff;transition:border .2s;}
    .sib-input:focus{border-color:${T.navyMid};box-shadow:0 0 0 3px rgba(0,40,128,.08);}
    .sib-card{background:#fff;border-radius:16px;box-shadow:0 2px 12px rgba(0,20,80,.07);overflow:hidden;}
    .nav-btn{display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 14px;border:none;background:none;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:10px;font-weight:500;color:${T.textSm};transition:color .2s;position:relative;}
    .nav-btn.active{color:${T.navy};font-weight:700;}
    .nav-btn.active::after{content:'';position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:20px;height:3px;background:${T.navy};border-radius:2px;}
    .qact-btn{display:flex;flex-direction:column;align-items:center;gap:6px;flex:1;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:13px 6px;cursor:pointer;color:#fff;font-family:'DM Sans',sans-serif;font-size:11px;font-weight:600;transition:all .2s;}
    .qact-btn:hover{background:rgba(255,255,255,.15);transform:translateY(-2px);}
    .payee-row{display:flex;align-items:center;gap:12px;padding:13px 16px;border:2px solid ${T.border};border-radius:13px;margin-bottom:9px;cursor:pointer;background:#fafcff;transition:all .15s;}
    .payee-row.sel{border-color:${T.navyMid};background:#f0f4ff;}
    .payee-row:hover{border-color:${T.silver};background:#f5f8ff;}
    .txn-row{display:flex;align-items:center;padding:13px 20px;border-bottom:1px solid #f4f6fc;gap:13px;transition:background .15s;}
    .txn-row:hover{background:#fafcff;}
    .tab-pill{padding:9px 18px;border-radius:30px;border:none;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:13px;font-weight:600;transition:all .2s;}
    .tab-pill.active{background:${T.navyMid};color:#fff;}
    .tab-pill.inactive{background:transparent;color:${T.textSm};}
    .tab-pill.inactive:hover{background:${T.surface};}
    .stat-card{background:#fff;border-radius:16px;padding:18px;box-shadow:0 2px 10px rgba(0,20,80,.06);}
    .progress-bar{height:6px;background:${T.surface};border-radius:10px;overflow:hidden;}
    .progress-fill{height:100%;border-radius:10px;transition:width .8s ease;}
    input[type=number]::-webkit-inner-spin-button,input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;}
  `;

  /* ─────────────────────────────────────────────
     LOGIN
  ───────────────────────────────────────────── */
  if(screen==="login") return (
    <div style={{minHeight:"100vh",background:`linear-gradient(145deg, ${T.navy} 0%, ${T.navyMid} 45%, #0045B5 80%, #1058CC 100%)`,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",fontFamily:"'DM Sans',sans-serif",padding:24,position:"relative",overflow:"hidden"}}>
      <style>{css}</style>

      {/* background geometry */}
      {[["-180px","-120px","380px","rgba(255,255,255,.03)"],[" 60%","55%","280px","rgba(201,168,76,.07)"],["10%","80%","200px","rgba(0,82,204,.15)"]].map(([l,t,s,c],i)=>(
        <div key={i} style={{position:"absolute",left:l,top:t,width:s,height:s,borderRadius:"50%",background:c,filter:"blur(60px)",pointerEvents:"none"}}/>
      ))}
      <div style={{position:"absolute",top:0,left:0,right:0,bottom:0,backgroundImage:`repeating-linear-gradient(0deg,transparent,transparent 39px,rgba(255,255,255,.015) 39px,rgba(255,255,255,.015) 40px),repeating-linear-gradient(90deg,transparent,transparent 39px,rgba(255,255,255,.015) 39px,rgba(255,255,255,.015) 40px)`,pointerEvents:"none"}}/>

      {/* brand */}
      <div style={{textAlign:"center",marginBottom:36,animation:"fadeUp .7s ease",position:"relative"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:14,marginBottom:10}}>
          <div style={{width:60,height:60,borderRadius:16,background:"linear-gradient(135deg,#C9A84C,#E8C96A)",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 0 0 8px rgba(201,168,76,.18),0 12px 36px rgba(201,168,76,.35)",animation:"floatUp 3s ease-in-out infinite"}}>
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <path d="M4 22 L16 6 L28 22 Z" stroke="white" strokeWidth="2.5" fill="none" strokeLinejoin="round"/>
              <path d="M10 22 L16 12 L22 22" stroke="white" strokeWidth="2" fill="rgba(255,255,255,.25)" strokeLinejoin="round"/>
              <rect x="12" y="22" width="8" height="4" rx="1" fill="white"/>
            </svg>
          </div>
          <div>
            <div style={{color:"#E8C96A",fontSize:26,fontWeight:700,fontFamily:"'Playfair Display',serif",letterSpacing:.5}}>Swift Investment Bank</div>
            <div style={{color:"rgba(255,255,255,.45)",fontSize:11,letterSpacing:3,marginTop:1}}>SIB · PRIVATE WEALTH BANKING</div>
          </div>
        </div>
      </div>

      {/* card */}
      <div style={{background:"rgba(255,255,255,.98)",borderRadius:24,padding:"38px 34px",width:"100%",maxWidth:420,boxShadow:"0 40px 100px rgba(0,0,0,.5)",animation:"scaleIn .5s ease .2s both"}}>
        <h2 style={{color:T.navy,fontSize:22,fontWeight:700,fontFamily:"'Playfair Display',serif",marginBottom:4}}>Secure Sign In</h2>
        <p style={{color:T.textSm,fontSize:13,marginBottom:28}}>Access your private banking portal</p>

        {loginErr && (
          <div style={{background:T.redLt,border:`1px solid #f9c4c0`,borderRadius:10,padding:"10px 14px",marginBottom:18,color:T.red,fontSize:13,display:"flex",gap:8}}>
            <span>⚠️</span><span>{loginErr}</span>
          </div>
        )}

        <label style={{display:"block",marginBottom:16}}>
          <span style={{fontSize:11,color:T.textMd,fontWeight:700,display:"block",marginBottom:7,letterSpacing:.6}}>USER ID / EMAIL</span>
          <input className="sib-input" type="email" value={loginEmail} onChange={e=>setLoginEmail(e.target.value)} placeholder="Enter your email address" onKeyDown={e=>e.key==="Enter"&&handleLogin()}/>
        </label>

        <label style={{display:"block",marginBottom:26}}>
          <span style={{fontSize:11,color:T.textMd,fontWeight:700,display:"block",marginBottom:7,letterSpacing:.6}}>PASSWORD</span>
          <div style={{position:"relative"}}>
            <input className="sib-input" type={showPass?"text":"password"} value={loginPass} onChange={e=>setLoginPass(e.target.value)} placeholder="Enter your password" style={{paddingRight:46}} onKeyDown={e=>e.key==="Enter"&&handleLogin()}/>
            <button onClick={()=>setShowPass(!showPass)} style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",color:T.textSm,fontSize:16,padding:4}}>{showPass?"🙈":"👁️"}</button>
          </div>
        </label>

        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:26}}>
          <label style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer"}}>
            <input type="checkbox" style={{accentColor:T.navyMid,width:16,height:16}}/>
            <span style={{fontSize:13,color:T.textMd}}>Remember device</span>
          </label>
          <span style={{color:T.blue,fontSize:13,cursor:"pointer",fontWeight:500}}>Forgot Password?</span>
        </div>

        <button className="sib-btn-primary" onClick={handleLogin} style={{width:"100%",fontSize:15,padding:"15px",borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",gap:10}}>
          {loginLoading
            ? <><span style={{width:18,height:18,border:"2.5px solid rgba(255,255,255,.3)",borderTopColor:"#fff",borderRadius:"50%",animation:"spin .8s linear infinite",display:"inline-block"}}/> Authenticating…</>
            : <><span>🔐</span> Sign In Securely</>}
        </button>

        <div style={{display:"flex",alignItems:"center",gap:10,margin:"22px 0 18px"}}>
          <div style={{flex:1,height:1,background:T.border}}/><span style={{color:T.textSm,fontSize:11,whiteSpace:"nowrap"}}>OR CONTINUE WITH</span><div style={{flex:1,height:1,background:T.border}}/>
        </div>

        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          {[{ico:"🔑",lbl:"Biometrics"},{ico:"📱",lbl:"Mobile Token"}].map(b=>(
            <button key={b.lbl} className="sib-btn-ghost" style={{borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",gap:7,fontSize:13}}>
              <span>{b.ico}</span>{b.lbl}
            </button>
          ))}
        </div>
      </div>

      <div style={{marginTop:28,color:"rgba(255,255,255,.28)",fontSize:11,textAlign:"center",lineHeight:1.8,position:"relative"}}>
        🔒 256-bit TLS Encryption · FDIC Insured · SIPC Protected<br/>
        © 2026 Swift Investment Bank N.A. · Member FDIC · Equal Housing Lender
      </div>
    </div>
  );

  /* ─────────────────────────────────────────────
     APP SHELL
  ───────────────────────────────────────────── */
  const hour = new Date().getHours();
  const greet = hour<12?"Good Morning":hour<17?"Good Afternoon":"Good Evening";

  return (
    <div style={{minHeight:"100vh",background:T.surface,fontFamily:"'DM Sans',sans-serif",display:"flex",flexDirection:"column",maxWidth:500,margin:"0 auto",position:"relative"}}>
      <style>{css}</style>

      {/* ── SMS Popup ── */}
      {smsShow && (
        <div style={{position:"fixed",top:14,left:"50%",transform:"translateX(-50%)",zIndex:9999,width:"92%",maxWidth:390,animation:"slideDown .45s cubic-bezier(.34,1.56,.64,1)"}}>
          <div style={{background:"#1C1C1E",borderRadius:20,padding:"16px 18px",boxShadow:"0 20px 60px rgba(0,0,0,.7)",display:"flex",gap:13,alignItems:"flex-start",border:"1px solid rgba(255,255,255,.07)"}}>
            <div style={{width:42,height:42,borderRadius:"50%",background:"linear-gradient(135deg,#34C759,#30D158)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:22,boxShadow:"0 4px 14px rgba(52,199,89,.4)"}}>💬</div>
            <div style={{flex:1}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:3}}>
                <span style={{color:"#fff",fontSize:13,fontWeight:700}}>Swift Investment Bank</span>
                <span style={{color:"#636366",fontSize:11}}>now</span>
              </div>
              <div style={{color:"#8E8E93",fontSize:11,marginBottom:5}}>SIB Security · +1 (888) 748-0039</div>
              <div style={{color:"#E5E5EA",fontSize:13,lineHeight:1.5}}>
                Your SIB verification code:<br/>
                <strong style={{color:"#E8C96A",fontSize:22,letterSpacing:5,display:"block",margin:"4px 0"}}>{genOtp}</strong>
                <span style={{fontSize:11,color:"#636366"}}>Valid 5 mins. Do not share. SIB will never ask for this code.</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Toast ── */}
      {toast && (
        <div style={{position:"fixed",bottom:88,left:"50%",transform:"translateX(-50%)",zIndex:9998,background:toast.type==="success"?T.green:T.navyMid,color:"#fff",borderRadius:30,padding:"12px 24px",fontSize:13,fontWeight:600,boxShadow:"0 8px 28px rgba(0,0,0,.3)",whiteSpace:"nowrap",animation:"fadeUp .3s ease"}}>
          {toast.type==="success"?"✅":"ℹ️"} {toast.msg}
        </div>
      )}

      {/* ══════════════════════════════════════
          HEADER / HERO
      ══════════════════════════════════════ */}
      <div style={{background:`linear-gradient(150deg, ${T.navy} 0%, ${T.navyMid} 55%, #0042B0 100%)`,padding:"22px 20px 32px",position:"relative",overflow:"hidden"}}>
        {/* subtle grid */}
        <div style={{position:"absolute",inset:0,backgroundImage:`repeating-linear-gradient(0deg,transparent,transparent 29px,rgba(255,255,255,.02) 29px,rgba(255,255,255,.02) 30px),repeating-linear-gradient(90deg,transparent,transparent 29px,rgba(255,255,255,.02) 29px,rgba(255,255,255,.02) 30px)`,pointerEvents:"none"}}/>

        {/* top bar */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24,position:"relative"}}>
          <div>
            <div style={{display:"flex",alignItems:"center",gap:7}}>
              <div style={{width:22,height:22,borderRadius:6,background:"linear-gradient(135deg,#C9A84C,#E8C96A)",display:"flex",alignItems:"center",justifyContent:"center"}}>
                <svg width="12" height="12" viewBox="0 0 32 32" fill="none"><path d="M4 22 L16 6 L28 22 Z" stroke="white" strokeWidth="3" fill="none" strokeLinejoin="round"/></svg>
              </div>
              <span style={{color:"rgba(255,255,255,.5)",fontSize:11,letterSpacing:2,fontWeight:600}}>SIB PRIVATE</span>
            </div>
            <div style={{color:"#fff",fontSize:17,fontWeight:700,marginTop:4}}>{greet} 👋</div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <div style={{position:"relative",cursor:"pointer"}} onClick={()=>showToast("2 new account alerts")}>
              <div style={{width:38,height:38,borderRadius:10,background:"rgba(255,255,255,.1)",border:"1px solid rgba(255,255,255,.12)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>🔔</div>
              <span style={{position:"absolute",top:-3,right:-3,width:11,height:11,background:"#E84040",borderRadius:"50%",border:`2px solid ${T.navy}`}}/>
            </div>
            <div onClick={()=>setTab("profile")} style={{width:42,height:42,borderRadius:12,background:"linear-gradient(135deg,#C9A84C,#E8C96A)",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",fontSize:13,fontWeight:700,color:T.navy,boxShadow:"0 4px 12px rgba(201,168,76,.35)"}}>SIB</div>
          </div>
        </div>

        {/* Balance card */}
        <div style={{background:"rgba(255,255,255,.07)",borderRadius:20,padding:"22px 22px 18px",border:"1px solid rgba(255,255,255,.1)",backdropFilter:"blur(12px)",position:"relative"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
            <div>
              <div style={{color:"rgba(255,255,255,.5)",fontSize:10,letterSpacing:1.5,fontWeight:600,marginBottom:8}}>TOTAL PORTFOLIO VALUE</div>
              <div style={{color:"#fff",fontSize:showBal?32:28,fontWeight:700,letterSpacing:-.5,transition:"font-size .2s",fontFamily:"'Playfair Display',serif"}}>
                {showBal ? fmtUSD(balance) : "••••••••••"}
              </div>
              <div style={{marginTop:8,display:"flex",alignItems:"center",gap:6}}>
                <span style={{background:"rgba(14,124,74,.25)",color:"#4ADE80",fontSize:11,fontWeight:600,padding:"2px 10px",borderRadius:20,border:"1px solid rgba(74,222,128,.2)"}}>▲ +$1.24M YTD</span>
                <span style={{color:"rgba(255,255,255,.35)",fontSize:11}}>+17.8%</span>
              </div>
            </div>
            <button onClick={()=>setShowBal(!showBal)} style={{background:"rgba(255,255,255,.1)",border:"1px solid rgba(255,255,255,.15)",borderRadius:9,padding:"8px 11px",color:"#fff",cursor:"pointer",fontSize:16}}>
              {showBal?"🙈":"👁️"}
            </button>
          </div>

          <div style={{display:"flex",gap:0,marginTop:18,paddingTop:14,borderTop:"1px solid rgba(255,255,255,.08)"}}>
            {[
              {lbl:"PRIMARY",val:"••••  4829"},
              {lbl:"ROUTING",val:"026009593"},
              {lbl:"TIER",val:"⭐ Platinum",col:"#E8C96A"},
            ].map(x=>(
              <div key={x.lbl} style={{flex:1}}>
                <div style={{color:"rgba(255,255,255,.4)",fontSize:9,fontWeight:700,letterSpacing:.5}}>{x.lbl}</div>
                <div style={{color:x.col||"#fff",fontSize:11,fontWeight:600,marginTop:3}}>{x.val}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick actions */}
        <div style={{display:"flex",gap:8,marginTop:16}}>
          {[
            {ico:"📤",lbl:"Transfer",act:()=>{resetTransfer();setTab("transfer");}},
            {ico:"📥",lbl:"Receive",act:()=>showToast("Share your account details to receive funds.")},
            {ico:"📊",lbl:"Invest",act:()=>showToast("Investment module loading…")},
            {ico:"💳",lbl:"Cards",act:()=>setTab("cards")},
          ].map(a=>(
            <button key={a.lbl} className="qact-btn" onClick={a.act}>
              <span style={{fontSize:22}}>{a.ico}</span>{a.lbl}
            </button>
          ))}
        </div>
      </div>

      {/* ══════════════════════════════════════
          CONTENT
      ══════════════════════════════════════ */}
      <div style={{flex:1,padding:"18px 14px 88px",overflowY:"auto"}}>

        {/* ────── DASHBOARD ────── */}
        {tab==="dashboard" && (
          <div style={{animation:"fadeUp .4s ease"}}>

            {/* Account summary grid */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:18}}>
              {[
                {lbl:"Checking",amt:"$2,847,391",ico:"🏦",chg:"+1.2%",bg:"#EFF6FF",col:"#1D4ED8"},
                {lbl:"Savings",amt:"$1,820,000",ico:"💎",chg:"+0.8%",bg:"#F0FDF4",col:T.green},
                {lbl:"Investment",amt:"$3,250,000",ico:"📈",chg:"+5.7%",bg:"#FDF4FF",col:"#7C3AED"},
                {lbl:"Credit Line",amt:"$850,000",ico:"💳",chg:"Available",bg:"#FEFCE8",col:"#92400E"},
              ].map(c=>(
                <div key={c.lbl} className="stat-card">
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                    <div style={{width:38,height:38,borderRadius:10,background:c.bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20}}>{c.ico}</div>
                    <span style={{color:c.col,fontSize:10,fontWeight:700,background:c.bg,padding:"2px 8px",borderRadius:20}}>{c.chg}</span>
                  </div>
                  <div style={{color:T.textSm,fontSize:10,fontWeight:600,marginTop:11,letterSpacing:.3}}>{c.lbl.toUpperCase()}</div>
                  <div style={{color:T.navy,fontSize:15,fontWeight:700,marginTop:3,fontFamily:"'Playfair Display',serif"}}>{c.amt}</div>
                </div>
              ))}
            </div>

            {/* SIB Market Pulse */}
            <div style={{background:`linear-gradient(135deg,${T.navy},${T.navyMid})`,borderRadius:16,padding:18,marginBottom:18,color:"#fff"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
                <span style={{fontSize:13,fontWeight:700,color:"rgba(255,255,255,.9)"}}>SIB Market Pulse</span>
                <span style={{color:"#E8C96A",fontSize:11,fontWeight:600}}>Live ●</span>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12}}>
                {[
                  {lbl:"S&P 500",val:"5,841.47",chg:"+1.23%",up:true},
                  {lbl:"DOW",val:"43,290.83",chg:"+0.87%",up:true},
                  {lbl:"NASDAQ",val:"18,440.29",chg:"-0.34%",up:false},
                ].map(m=>(
                  <div key={m.lbl} style={{background:"rgba(255,255,255,.07)",borderRadius:10,padding:"10px 12px"}}>
                    <div style={{color:"rgba(255,255,255,.5)",fontSize:9,fontWeight:600,marginBottom:4}}>{m.lbl}</div>
                    <div style={{color:"#fff",fontSize:13,fontWeight:700}}>{m.val}</div>
                    <div style={{color:m.up?"#4ADE80":"#F87171",fontSize:10,fontWeight:600,marginTop:2}}>{m.chg}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Transactions */}
            <div className="sib-card" style={{marginBottom:18}}>
              <div style={{padding:"16px 20px 12px",display:"flex",justifyContent:"space-between",alignItems:"center",borderBottom:`1px solid ${T.border}`}}>
                <span style={{color:T.navy,fontWeight:700,fontSize:15}}>Recent Activity</span>
                <span style={{color:T.blue,fontSize:12,cursor:"pointer",fontWeight:500}} onClick={()=>setTab("transactions")}>View All →</span>
              </div>
              {txns.slice(0,6).map((t,i)=>(
                <div key={t.id} className="txn-row" style={{borderBottom:i<5?`1px solid #F4F6FC`:"none"}}>
                  <div style={{width:42,height:42,borderRadius:12,background:t.type==="credit"?T.greenLt:T.redLt,display:"flex",alignItems:"center",justifyContent:"center",fontSize:19,flexShrink:0}}>
                    {CAT_ICO[t.cat]||"💳"}
                  </div>
                  <div style={{flex:1}}>
                    <div style={{color:T.text,fontSize:13,fontWeight:600}}>{t.desc}</div>
                    <div style={{color:T.textSm,fontSize:11,marginTop:2}}>{t.date} · {t.cat}</div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{color:t.type==="credit"?T.green:T.red,fontSize:13,fontWeight:700}}>
                      {t.type==="credit"?"+":"-"}{fmtUSD(t.amt)}
                    </div>
                    <div style={{fontSize:10,color:T.silver,marginTop:1}}>Settled</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Spending breakdown */}
            <div className="sib-card" style={{padding:18}}>
              <div style={{fontSize:15,fontWeight:700,color:T.navy,marginBottom:14}}>Spending Breakdown · June</div>
              {[
                {lbl:"Investments",pct:80,amt:"$3,250,000",col:"#1D4ED8"},
                {lbl:"Travel",pct:55,amt:"$107,920",col:"#7C3AED"},
                {lbl:"Shopping",pct:40,amt:"$215,000",col:"#C9A84C"},
                {lbl:"Subscriptions",pct:20,amt:"$24,000",col:"#0E7C4A"},
                {lbl:"Fees",pct:8,amt:"$3,500",col:"#6B7A99"},
              ].map(s=>(
                <div key={s.lbl} style={{marginBottom:12}}>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                    <span style={{fontSize:12,color:T.textMd,fontWeight:500}}>{s.lbl}</span>
                    <span style={{fontSize:12,fontWeight:700,color:T.text}}>{s.amt}</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{width:`${s.pct}%`,background:s.col}}/>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ────── TRANSACTIONS ────── */}
        {tab==="transactions" && (
          <div style={{animation:"fadeUp .4s ease"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
              <h3 style={{color:T.navy,fontSize:17,fontFamily:"'Playfair Display',serif"}}>Transaction History</h3>
              <div style={{fontSize:11,color:T.textSm,background:"#fff",border:`1px solid ${T.border}`,borderRadius:20,padding:"4px 12px"}}>June 2026</div>
            </div>
            <div className="sib-card">
              {txns.map((t,i)=>(
                <div key={t.id} className="txn-row" style={{borderBottom:i<txns.length-1?`1px solid #F4F6FC`:"none"}}>
                  <div style={{width:44,height:44,borderRadius:13,background:t.type==="credit"?T.greenLt:T.redLt,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>
                    {CAT_ICO[t.cat]||"💳"}
                  </div>
                  <div style={{flex:1}}>
                    <div style={{color:T.text,fontSize:13,fontWeight:600}}>{t.desc}</div>
                    <div style={{color:T.textSm,fontSize:11,marginTop:2}}>{t.date} · {t.cat}</div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{color:t.type==="credit"?T.green:T.red,fontSize:13,fontWeight:700}}>
                      {t.type==="credit"?"+":"-"}{fmtUSD(t.amt)}
                    </div>
                    <div style={{fontSize:10,color:"#CBD5E1",marginTop:1}}>✔ Completed</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ────── TRANSFER ────── */}
        {tab==="transfer" && (
          <div style={{animation:"fadeUp .4s ease"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
              <h3 style={{color:T.navy,fontSize:17,fontFamily:"'Playfair Display',serif"}}>Wire Transfer</h3>
              {txStep>0&&txStep<3&&<button onClick={resetTransfer} style={{fontSize:12,color:T.textSm,background:"none",border:"none",cursor:"pointer"}}>✕ Cancel</button>}
            </div>

            {/* Progress */}
            {txStep<3 && txStep!==4 && (
              <div style={{display:"flex",alignItems:"center",marginBottom:22}}>
                {["Details","Review","Verify"].map((s,i)=>(
                  <div key={s} style={{display:"flex",alignItems:"center",flex:1}}>
                    <div style={{display:"flex",flexDirection:"column",alignItems:"center",flex:1}}>
                      <div style={{width:30,height:30,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,border:"2px solid",borderColor:txStep>=i?T.navyMid:T.border,background:txStep>i?T.navyMid:txStep===i?"#fff":"#f8fafc",color:txStep>i?"#fff":txStep===i?T.navyMid:T.textSm,transition:"all .3s"}}>
                        {txStep>i?"✓":i+1}
                      </div>
                      <span style={{fontSize:9,color:txStep>=i?T.navyMid:T.textSm,marginTop:4,fontWeight:txStep===i?700:400}}>{s}</span>
                    </div>
                    {i<2&&<div style={{flex:1,height:2,background:txStep>i?T.navyMid:T.border,margin:"0 4px 14px",transition:"background .3s"}}/>}
                  </div>
                ))}
              </div>
            )}

            {/* ── Step 0: Details ── */}
            {txStep===0 && (
              <>
                {/* Saved vs New toggle */}
                <div className="sib-card" style={{padding:18,marginBottom:14}}>
                  <div style={{display:"flex",background:T.surface,borderRadius:12,padding:4,marginBottom:16,gap:4}}>
                    {["saved","new"].map(m=>(
                      <button key={m} onClick={()=>{setRecipientMode(m);setSelPayee(null);setTxErr("");}} style={{flex:1,padding:"10px",borderRadius:9,border:"none",cursor:"pointer",fontFamily:"'DM Sans',sans-serif",fontSize:13,fontWeight:600,transition:"all .2s",background:recipientMode===m?"#fff":T.surface,color:recipientMode===m?T.navy:T.textSm,boxShadow:recipientMode===m?"0 2px 8px rgba(0,0,0,.1)":"none"}}>
                        {m==="saved"?"📋 Saved Payees":"➕ New Recipient"}
                      </button>
                    ))}
                  </div>

                  {recipientMode==="saved" ? (
                    <>
                      <div style={{fontSize:12,color:T.textSm,fontWeight:600,marginBottom:10,letterSpacing:.3}}>SELECT PAYEE</div>
                      {SAVED_PAYEES.map(p=>(
                        <div key={p.id} className={`payee-row ${selPayee?.id===p.id?"sel":""}`} onClick={()=>setSelPayee(p)}>
                          <Av initials={p.avatar} color={p.color}/>
                          <div style={{flex:1}}>
                            <div style={{color:T.text,fontSize:13,fontWeight:700}}>{p.name}</div>
                            <div style={{color:T.textSm,fontSize:11,marginTop:1}}>{p.bank} · {p.acct}</div>
                          </div>
                          {selPayee?.id===p.id && <div style={{width:24,height:24,borderRadius:"50%",background:T.navyMid,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:13}}>✓</div>}
                        </div>
                      ))}
                    </>
                  ):(
                    <>
                      <div style={{fontSize:12,color:T.textSm,fontWeight:600,marginBottom:12,letterSpacing:.3}}>RECIPIENT DETAILS</div>
                      {[
                        {lbl:"Full Name / Business",key:"name",ph:"Recipient's full name"},
                        {lbl:"Bank Name",key:"bank",ph:"e.g. JPMorgan Chase"},
                        {lbl:"Routing Number",key:"routing",ph:"9-digit ABA routing number"},
                        {lbl:"Account Number",key:"account",ph:"Account number"},
                      ].map(f=>(
                        <label key={f.key} style={{display:"block",marginBottom:14}}>
                          <span style={{fontSize:11,color:T.textMd,fontWeight:700,display:"block",marginBottom:6,letterSpacing:.5}}>{f.lbl.toUpperCase()}</span>
                          <input className="sib-input" value={newAcct[f.key]} onChange={e=>setNewAcct(p=>({...p,[f.key]:e.target.value}))} placeholder={f.ph}/>
                        </label>
                      ))}
                    </>
                  )}
                </div>

                {/* Amount */}
                {recipientMode==="saved" && (
                  <div className="sib-card" style={{padding:18,marginBottom:14}}>
                    <div style={{fontSize:12,color:T.textSm,fontWeight:600,marginBottom:10,letterSpacing:.3}}>TRANSFER AMOUNT</div>
                    <div style={{position:"relative",marginBottom:8}}>
                      <span style={{position:"absolute",left:14,top:"50%",transform:"translateY(-50%)",color:T.textMd,fontSize:22,fontWeight:700}}>$</span>
                      <input type="number" value={txAmt} onChange={e=>setTxAmt(e.target.value)} placeholder="0.00"
                        className="sib-input"
                        style={{paddingLeft:38,fontSize:24,fontWeight:700,color:T.navy,borderRadius:12}}/>
                    </div>
                    <div style={{color:T.textSm,fontSize:11,marginBottom:12}}>Available: {fmtUSD(balance)} · Limit: $5,000,000/day</div>
                    <div style={{display:"flex",gap:8,marginBottom:16}}>
                      {[5000,25000,100000,500000].map(v=>(
                        <button key={v} onClick={()=>setTxAmt(String(v))} style={{flex:1,padding:"8px 4px",border:`1.5px solid ${txAmt===String(v)?T.navyMid:T.border}`,borderRadius:9,background:txAmt===String(v)?"#f0f4ff":"#fff",color:txAmt===String(v)?T.navyMid:T.textSm,fontSize:10,cursor:"pointer",fontWeight:txAmt===String(v)?700:400,fontFamily:"'DM Sans',sans-serif",transition:"all .15s"}}>
                          ${v>=1000000?v/1000000+"M":v/1000+"K"}
                        </button>
                      ))}
                    </div>
                    <label style={{display:"block"}}>
                      <span style={{fontSize:11,color:T.textMd,fontWeight:700,display:"block",marginBottom:6,letterSpacing:.5}}>NOTE (OPTIONAL)</span>
                      <input className="sib-input" value={txNote} onChange={e=>setTxNote(e.target.value)} placeholder="Wire memo / reference"/>
                    </label>
                  </div>
                )}

                {txErr && <div style={{background:T.redLt,border:`1px solid #f9c4c0`,borderRadius:10,padding:"10px 14px",marginBottom:12,color:T.red,fontSize:13,display:"flex",gap:8}}>⚠️ {txErr}</div>}

                <button className="sib-btn-primary" onClick={handleReview} style={{width:"100%",fontSize:15,padding:"15px",borderRadius:12}}>
                  {recipientMode==="new"?"Proceed →":"Review Transfer →"}
                </button>
              </>
            )}

            {/* ── Step 4: Contact Support ── */}
            {txStep===4 && (
              <div style={{animation:"scaleIn .4s ease"}}>
                <div style={{background:"#fff",borderRadius:20,padding:"32px 24px",boxShadow:"0 2px 20px rgba(0,20,80,.1)",textAlign:"center",marginBottom:16}}>
                  <div style={{width:80,height:80,borderRadius:"50%",background:"linear-gradient(135deg,#FEF3CD,#FDE8A0)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:42,margin:"0 auto 20px",boxShadow:"0 8px 28px rgba(180,83,9,.15)"}}>🔒</div>
                  <h3 style={{color:T.navy,fontSize:20,fontFamily:"'Playfair Display',serif",marginBottom:10}}>Security Verification Required</h3>
                  <p style={{color:T.textMd,fontSize:14,lineHeight:1.65,marginBottom:22}}>
                    For your protection, <strong>adding a new payee</strong> requires identity verification through our Secure Client Services team. This is a mandatory anti-fraud procedure for all new wire recipients.
                  </p>

                  {/* info box */}
                  <div style={{background:`linear-gradient(135deg,${T.navy},${T.navyMid})`,borderRadius:16,padding:20,marginBottom:20,textAlign:"left"}}>
                    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
                      <div style={{width:36,height:36,borderRadius:10,background:"rgba(201,168,76,.2)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>📧</div>
                      <div>
                        <div style={{color:"rgba(255,255,255,.5)",fontSize:10,fontWeight:700,letterSpacing:1}}>CUSTOMER SUPPORT EMAIL</div>
                        <div style={{color:"#E8C96A",fontSize:14,fontWeight:700,marginTop:2}}>Infoswiftibn@yahoo.com</div>
                      </div>
                    </div>
                    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
                      <div style={{width:36,height:36,borderRadius:10,background:"rgba(201,168,76,.2)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>📞</div>
                      <div>
                        <div style={{color:"rgba(255,255,255,.5)",fontSize:10,fontWeight:700,letterSpacing:1}}>PRIVATE BANKING HOTLINE</div>
                        <div style={{color:"#fff",fontSize:14,fontWeight:700,marginTop:2}}>+1 (888) SIB-WIRE · 24/7</div>
                      </div>
                    </div>
                    <div style={{display:"flex",alignItems:"flex-start",gap:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:"rgba(201,168,76,.2)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0}}>📋</div>
                      <div>
                        <div style={{color:"rgba(255,255,255,.5)",fontSize:10,fontWeight:700,letterSpacing:1}}>WHAT TO PROVIDE</div>
                        <div style={{color:"rgba(255,255,255,.8)",fontSize:12,marginTop:4,lineHeight:1.7}}>
                          • Your SIB Client ID<br/>
                          • Recipient's full banking details<br/>
                          • Purpose of the wire transfer<br/>
                          • Government-issued ID (if required)
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{background:"#FFF7ED",border:"1px solid #FED7AA",borderRadius:12,padding:"12px 16px",marginBottom:20,textAlign:"left",display:"flex",gap:8}}>
                    <span style={{fontSize:16,flexShrink:0}}>⏱️</span>
                    <div style={{color:"#92400E",fontSize:12,lineHeight:1.6}}>
                      <strong>Processing Time:</strong> New payees are typically activated within <strong>1–2 business hours</strong> during banking hours (Mon–Fri, 8AM–8PM ET). You will receive an OTP confirmation once your recipient has been approved and added.
                    </div>
                  </div>

                  <a href={`mailto:Infoswiftibn@yahoo.com?subject=New Payee Authorization – ${newAcct.name}&body=Client Request: Please authorize the following new wire recipient:%0A%0AName: ${newAcct.name}%0ABank: ${newAcct.bank}%0ARouting: ${newAcct.routing}%0AAccount: ${newAcct.account}`}
                    style={{display:"block",width:"100%",padding:"15px",background:`linear-gradient(135deg,${T.navy},${T.navyMid})`,color:"#fff",border:"none",borderRadius:12,fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"'DM Sans',sans-serif",textDecoration:"none",textAlign:"center",boxSizing:"border-box"}}>
                    📧 Email Support: Infoswiftibn@yahoo.com
                  </a>
                  <button onClick={resetTransfer} className="sib-btn-ghost" style={{width:"100%",marginTop:10,borderRadius:12}}>← Back to Transfer</button>
                </div>

                <div style={{background:"#F0FDF4",border:"1px solid #BBF7D0",borderRadius:12,padding:"12px 16px",display:"flex",gap:8}}>
                  <span style={{fontSize:16,flexShrink:0}}>🛡️</span>
                  <div style={{color:"#065F46",fontSize:12,lineHeight:1.6}}>
                    <strong>Your security is our priority.</strong> This verification step protects you from unauthorized wire transfers and account takeover fraud.
                  </div>
                </div>
              </div>
            )}

            {/* ── Step 1: Review ── */}
            {txStep===1 && (
              <div style={{animation:"fadeUp .3s ease"}}>
                <div className="sib-card" style={{padding:22,marginBottom:14}}>
                  <h3 style={{color:T.navy,fontSize:16,fontFamily:"'Playfair Display',serif",marginBottom:18}}>Transfer Summary</h3>
                  {[
                    {lbl:"From Account",val:"Premier Checking ••••4829"},
                    {lbl:"To",val:selPayee?.name},
                    {lbl:"Recipient Bank",val:`${selPayee?.bank} · ${selPayee?.acct}`},
                    {lbl:"Routing Number",val:selPayee?.routing},
                    {lbl:"Amount",val:fmtUSD(parseFloat(txAmt)),big:true,col:T.navy},
                    {lbl:"Wire Fee",val:"Waived – Platinum Tier",col:T.green},
                    {lbl:"Total Deducted",val:fmtUSD(parseFloat(txAmt)),bold:true},
                    {lbl:"Memo",val:txNote||"—"},
                    {lbl:"Settlement",val:"Instant · Fedwire"},
                    {lbl:"Date",val:fmtDate()},
                  ].map(r=>(
                    <div key={r.lbl} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 0",borderBottom:`1px solid ${T.surface}`}}>
                      <span style={{color:T.textSm,fontSize:13}}>{r.lbl}</span>
                      <span style={{color:r.col||(r.bold?T.navy:"#374151"),fontSize:r.big?18:13,fontWeight:r.big||r.bold?700:500,maxWidth:"60%",textAlign:"right"}}>{r.val}</span>
                    </div>
                  ))}
                </div>
                <div style={{background:T.amberLt,border:`1px solid #FCD34D`,borderRadius:12,padding:"12px 16px",marginBottom:14,fontSize:12,color:T.amber,display:"flex",gap:8}}>
                  <span style={{flexShrink:0}}>⚠️</span>
                  <span>Wire transfers are final and <strong>cannot be reversed</strong>. A one-time passcode will be sent to your registered mobile number.</span>
                </div>
                <div style={{display:"flex",gap:10}}>
                  <button className="sib-btn-ghost" onClick={()=>setTxStep(0)} style={{flex:1,borderRadius:12}}>← Edit</button>
                  <button className="sib-btn-primary" onClick={handleSendOTP} style={{flex:2,borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",gap:7}}>🔐 Confirm & Send OTP</button>
                </div>
              </div>
            )}

            {/* ── Step 2: OTP ── */}
            {txStep===2 && (
              <div style={{animation:"fadeUp .3s ease"}}>
                <div className="sib-card" style={{padding:28,textAlign:"center",marginBottom:12}}>
                  <div style={{width:80,height:80,borderRadius:"50%",background:"linear-gradient(135deg,#DBEAFE,#BFDBFE)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:40,margin:"0 auto 18px",boxShadow:"0 8px 28px rgba(59,130,246,.18)"}}>🔐</div>
                  <h3 style={{color:T.navy,fontSize:19,fontFamily:"'Playfair Display',serif",marginBottom:8}}>One-Time Passcode</h3>
                  <p style={{color:T.textMd,fontSize:13,marginBottom:4}}>Sent to your registered number</p>
                  <p style={{color:T.navy,fontSize:14,fontWeight:700,marginBottom:24}}>+1 (888) ••• ••39</p>

                  {/* OTP boxes */}
                  <div style={{display:"flex",gap:8,justifyContent:"center",marginBottom:18}}>
                    {otp.map((v,i)=>(
                      <input key={i} ref={el=>otpRefs.current[i]=el}
                        type="text" inputMode="numeric" maxLength={1} value={v}
                        onChange={e=>handleOtpInput(e.target.value,i)}
                        onKeyDown={e=>handleOtpKey(e,i)}
                        style={{width:48,height:60,textAlign:"center",fontSize:26,fontWeight:700,border:`2px solid ${v?T.navyMid:T.border}`,borderRadius:13,outline:"none",fontFamily:"'Playfair Display',serif",color:T.navy,background:v?"#F0F4FF":"#FAFCFF",transition:"all .15s",boxShadow:v?`0 0 0 3px rgba(0,40,128,.08)`:"none"}}
                        onFocus={e=>{e.target.style.border=`2px solid ${T.navyMid}`;e.target.style.boxShadow="0 0 0 3px rgba(0,40,128,.08)"}}
                        onBlur={e=>{e.target.style.border=`2px solid ${v?T.navyMid:T.border}`;e.target.style.boxShadow=v?"0 0 0 3px rgba(0,40,128,.08)":"none"}}
                      />
                    ))}
                  </div>

                  {otpErr && <div style={{background:T.redLt,border:`1px solid #f9c4c0`,borderRadius:10,padding:"10px 14px",marginBottom:14,color:T.red,fontSize:13}}>⚠️ {otpErr}</div>}

                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:22}}>
                    <span style={{color:T.textSm,fontSize:12}}>
                      {otpTimer>0
                        ?<>Expires in <strong style={{color:otpTimer<60?T.red:T.navyMid}}>{fmtTimer(otpTimer)}</strong></>
                        :<span style={{color:T.red}}>Code expired</span>}
                    </span>
                    <span onClick={handleSendOTP} style={{color:T.blue,fontSize:12,cursor:"pointer",fontWeight:600}}>Resend Code</span>
                  </div>

                  <button className="sib-btn-primary" onClick={handleVerify} disabled={verifying}
                    style={{width:"100%",padding:"15px",borderRadius:12,fontSize:15,opacity:verifying?.7:1,display:"flex",alignItems:"center",justifyContent:"center",gap:9,cursor:verifying?"not-allowed":"pointer"}}>
                    {verifying
                      ?<><span style={{width:18,height:18,border:"2.5px solid rgba(255,255,255,.3)",borderTopColor:"#fff",borderRadius:"50%",animation:"spin .8s linear infinite",display:"inline-block"}}/>Verifying…</>
                      :"Authorize Transfer"}
                  </button>
                  <button onClick={()=>setTxStep(1)} style={{width:"100%",padding:"12px",background:"none",color:T.textSm,border:"none",fontSize:13,cursor:"pointer",fontFamily:"'DM Sans',sans-serif",marginTop:8}}>← Back</button>
                </div>

                <div style={{background:T.surface,borderRadius:14,padding:"14px 16px",border:`1px solid ${T.border}`}}>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                    <span style={{color:T.textSm,fontSize:12}}>Sending to</span>
                    <span style={{color:T.navy,fontSize:12,fontWeight:700}}>{selPayee?.name}</span>
                  </div>
                  <div style={{display:"flex",justifyContent:"space-between"}}>
                    <span style={{color:T.textSm,fontSize:12}}>Amount</span>
                    <span style={{color:T.navyMid,fontSize:15,fontWeight:700,fontFamily:"'Playfair Display',serif"}}>{fmtUSD(parseFloat(txAmt))}</span>
                  </div>
                </div>
              </div>
            )}

            {/* ── Step 3: Success ── */}
            {txStep===3 && (
              <div style={{textAlign:"center",animation:"scaleIn .45s ease"}}>
                <div style={{width:100,height:100,borderRadius:"50%",background:"linear-gradient(135deg,#DCFCE7,#BBF7D0)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:52,margin:"0 auto 22px",boxShadow:"0 12px 40px rgba(14,124,74,.2)"}}>✅</div>
                <h2 style={{color:T.navy,fontFamily:"'Playfair Display',serif",marginBottom:8,fontSize:24}}>Wire Transfer Complete</h2>
                <p style={{color:T.textMd,fontSize:14,marginBottom:26}}>Your funds have been dispatched via Fedwire.</p>

                <div className="sib-card" style={{padding:20,marginBottom:20,textAlign:"left"}}>
                  <div style={{textAlign:"center",padding:"10px 0 16px",borderBottom:`1px solid ${T.surface}`,marginBottom:14}}>
                    <div style={{color:T.textSm,fontSize:12}}>Total Wired</div>
                    <div style={{color:T.navy,fontSize:32,fontWeight:700,marginTop:4,fontFamily:"'Playfair Display',serif"}}>{fmtUSD(parseFloat(txAmt))}</div>
                  </div>
                  {[
                    {lbl:"Beneficiary",val:selPayee?.name},
                    {lbl:"Destination Bank",val:selPayee?.bank},
                    {lbl:"Account",val:selPayee?.acct},
                    {lbl:"Timestamp",val:fmtDate()},
                    {lbl:"Reference",val:`SIB${Date.now().toString().slice(-10)}`},
                    {lbl:"Settlement",val:"✅ Fedwire Confirmed",col:T.green},
                    {lbl:"New Balance",val:fmtUSD(balance),col:T.navyMid,bold:true},
                  ].map(r=>(
                    <div key={r.lbl} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:`1px solid ${T.surface}`}}>
                      <span style={{color:T.textSm,fontSize:12}}>{r.lbl}</span>
                      <span style={{color:r.col||"#374151",fontSize:12,fontWeight:r.bold?700:500}}>{r.val}</span>
                    </div>
                  ))}
                </div>

                <div style={{display:"flex",gap:10}}>
                  <button className="sib-btn-primary" onClick={()=>{setTab("dashboard");resetTransfer();}} style={{flex:1,borderRadius:12}}>Dashboard</button>
                  <button className="sib-btn-ghost" onClick={resetTransfer} style={{flex:1,borderRadius:12}}>New Wire</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ────── CARDS ────── */}
        {tab==="cards" && (
          <div style={{animation:"fadeUp .4s ease"}}>
            <h3 style={{color:T.navy,fontSize:17,fontFamily:"'Playfair Display',serif",marginBottom:14}}>My Cards</h3>

            {/* Primary card */}
            <div style={{background:`linear-gradient(135deg, ${T.navy} 0%, ${T.navyMid} 50%, #0052CC 100%)`,borderRadius:22,padding:"28px 24px",marginBottom:16,color:"#fff",boxShadow:`0 16px 48px rgba(0,26,87,.4)`,position:"relative",overflow:"hidden"}}>
              <div style={{position:"absolute",right:-40,top:-40,width:180,height:180,borderRadius:"50%",background:"rgba(255,255,255,.04)"}}/>
              <div style={{position:"absolute",right:20,bottom:-30,width:130,height:130,borderRadius:"50%",background:"rgba(201,168,76,.08)"}}/>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:32,position:"relative"}}>
                <div>
                  <div style={{display:"flex",alignItems:"center",gap:6}}>
                    <div style={{width:20,height:20,borderRadius:5,background:"linear-gradient(135deg,#C9A84C,#E8C96A)"}}>
                      <svg width="20" height="20" viewBox="0 0 32 32" fill="none"><path d="M4 22 L16 6 L28 22 Z" stroke="white" strokeWidth="3" fill="none" strokeLinejoin="round"/></svg>
                    </div>
                    <span style={{fontSize:12,fontWeight:700,color:"rgba(255,255,255,.7)",letterSpacing:1.5}}>SWIFT INVESTMENT BANK</span>
                  </div>
                  <div style={{fontSize:10,color:"rgba(255,255,255,.4)",marginTop:2,letterSpacing:1}}>SIB PLATINUM INFINITE</div>
                </div>
                <div style={{fontSize:11,color:"rgba(255,255,255,.5)",letterSpacing:1}}>VISA</div>
              </div>
              <div style={{fontSize:16,letterSpacing:5,marginBottom:22,color:"rgba(255,255,255,.9)",fontFamily:"'DM Sans',sans-serif",fontWeight:300}}>4829  ••••  ••••  7391</div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end"}}>
                <div>
                  <div style={{fontSize:9,color:"rgba(255,255,255,.45)",letterSpacing:1,marginBottom:3}}>CARD HOLDER</div>
                  <div style={{fontSize:12,fontWeight:700,letterSpacing:.5}}>TOM JONES WOODWARD</div>
                </div>
                <div>
                  <div style={{fontSize:9,color:"rgba(255,255,255,.45)",letterSpacing:1,marginBottom:3}}>VALID THRU</div>
                  <div style={{fontSize:12,fontWeight:700}}>06/31</div>
                </div>
                <div style={{display:"flex"}}>
                  <div style={{width:32,height:32,borderRadius:"50%",background:"rgba(201,168,76,.6)"}}/>
                  <div style={{width:32,height:32,borderRadius:"50%",background:"rgba(201,168,76,.8)",marginLeft:-16}}/>
                </div>
              </div>
            </div>

            <div className="sib-card" style={{padding:18,marginBottom:14}}>
              <div style={{fontSize:14,fontWeight:700,color:T.navy,marginBottom:14}}>Card Summary</div>
              {[
                {lbl:"Card Status",val:"● Active & Unlocked",col:T.green},
                {lbl:"Credit Limit",val:"$1,000,000.00"},
                {lbl:"Available Credit",val:"$976,400.00",col:T.navyMid},
                {lbl:"Statement Balance",val:"$23,600.00"},
                {lbl:"Minimum Payment",val:"$1,180.00"},
                {lbl:"Payment Due",val:"July 1, 2026",col:T.red},
                {lbl:"Rewards Points",val:"⭐ 5,482,100 pts"},
                {lbl:"Cashback Earned",val:"$8,740.50",col:T.green},
              ].map(r=>(
                <div key={r.lbl} style={{display:"flex",justifyContent:"space-between",padding:"11px 0",borderBottom:`1px solid ${T.surface}`}}>
                  <span style={{color:T.textMd,fontSize:13}}>{r.lbl}</span>
                  <span style={{color:r.col||T.text,fontSize:13,fontWeight:600}}>{r.val}</span>
                </div>
              ))}
            </div>

            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              {[
                {ico:"🔒",lbl:"Lock Card",bg:"#FEF2F2",brd:"#FECACA",col:"#DC2626"},
                {ico:"🌍",lbl:"Travel Mode",bg:"#EFF6FF",brd:"#BFDBFE",col:"#1D4ED8"},
                {ico:"💳",lbl:"Virtual Card",bg:"#F0FDF4",brd:"#BBF7D0",col:T.green},
                {ico:"🚨",lbl:"Report Lost",bg:"#FFF7ED",brd:"#FED7AA",col:"#EA580C"},
              ].map(a=>(
                <button key={a.lbl} style={{background:a.bg,border:`1.5px solid ${a.brd}`,borderRadius:14,padding:"18px",textAlign:"center",cursor:"pointer",fontFamily:"'DM Sans',sans-serif",transition:"transform .2s"}}
                  onMouseEnter={e=>e.currentTarget.style.transform="translateY(-2px)"}
                  onMouseLeave={e=>e.currentTarget.style.transform="none"}>
                  <div style={{fontSize:28,marginBottom:7}}>{a.ico}</div>
                  <div style={{color:a.col,fontSize:12,fontWeight:700}}>{a.lbl}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ────── PROFILE ────── */}
        {tab==="profile" && (
          <div style={{animation:"fadeUp .4s ease"}}>
            <div style={{background:`linear-gradient(135deg,${T.navy},${T.navyMid},${T.blue})`,borderRadius:20,padding:"26px 22px",marginBottom:14,textAlign:"center",color:"#fff"}}>
              <div style={{width:84,height:84,borderRadius:22,background:"linear-gradient(135deg,#C9A84C,#E8C96A)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,fontWeight:800,color:T.navy,margin:"0 auto 14px",boxShadow:"0 8px 28px rgba(201,168,76,.35)",letterSpacing:1}}>SIB</div>
              <div style={{fontSize:12,color:"rgba(255,255,255,.5)",marginTop:4}}>Private Wealth Banking · Platinum</div>
              <div style={{display:"inline-block",background:"rgba(201,168,76,.18)",color:"#E8C96A",borderRadius:20,padding:"4px 18px",fontSize:11,marginTop:10,fontWeight:700,border:"1px solid rgba(201,168,76,.3)"}}>⭐ Platinum Client</div>
            </div>

            {[
              {title:"Account Details",rows:[
                {ico:"🏦",lbl:"Account Type",val:"SIB Premier Platinum Checking"},
                {ico:"💳",lbl:"Primary Account",val:"••••  ••••  ••••  4829"},
                {ico:"🔢",lbl:"Routing Number",val:"026009593"},
                {ico:"📅",lbl:"Member Since",val:"January 15, 2019"},
                {ico:"💰",lbl:"Portfolio Value",val:fmtUSD(balance),col:T.navyMid},
              ]},
              {title:"Contact & Security",rows:[
                {ico:"📞",lbl:"Support Email",val:"Infoswiftibn@yahoo.com",col:T.blue},
                {ico:"📱",lbl:"Hotline",val:"+1 (888) SIB-WIRE"},
                {ico:"🛡️",lbl:"Security Level",val:"Enhanced 2FA Active",col:T.green},
                {ico:"🌐",lbl:"Region",val:"United States · USD"},
              ]},
            ].map(g=>(
              <div key={g.title} className="sib-card" style={{marginBottom:14,overflow:"hidden"}}>
                <div style={{padding:"14px 20px",borderBottom:`1px solid ${T.surface}`,color:T.navy,fontWeight:700,fontSize:14,fontFamily:"'DM Sans',sans-serif"}}>{g.title}</div>
                {g.rows.map(r=>(
                  <div key={r.lbl} style={{display:"flex",alignItems:"center",padding:"14px 20px",borderBottom:`1px solid ${T.surface}`}}>
                    <span style={{fontSize:20,marginRight:14}}>{r.ico}</span>
                    <div style={{flex:1}}>
                      <div style={{color:T.textSm,fontSize:11,fontWeight:600,letterSpacing:.3}}>{r.lbl.toUpperCase()}</div>
                      <div style={{color:r.col||T.text,fontSize:13,fontWeight:600,marginTop:3}}>{r.val}</div>
                    </div>
                  </div>
                ))}
              </div>
            ))}

            <button onClick={()=>setScreen("login")} style={{width:"100%",padding:"14px",background:"#fff",color:T.red,border:`1.5px solid #FECACA`,borderRadius:12,fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>
              🔓 Sign Out Securely
            </button>
          </div>
        )}

        {/* ────── SETTINGS ────── */}
        {tab==="settings" && (
          <div style={{animation:"fadeUp .4s ease"}}>
            <h3 style={{color:T.navy,fontSize:17,fontFamily:"'Playfair Display',serif",marginBottom:14}}>Settings</h3>
            {[
              {sec:"Security",items:[
                {ico:"🔐",lbl:"Security & 2FA",sub:"Hardware key · Biometrics · OTP active"},
                {ico:"📱",lbl:"Trusted Devices",sub:"3 devices authorized"},
                {ico:"🛡️",lbl:"Fraud Monitoring",sub:"AI-powered real-time surveillance"},
                {ico:"🔑",lbl:"Change Password",sub:"Last changed 32 days ago"},
              ]},
              {sec:"Account",items:[
                {ico:"🔔",lbl:"Notifications",sub:"Push · SMS · Email alerts"},
                {ico:"📄",lbl:"Statements",sub:"Download PDF statements"},
                {ico:"💱",lbl:"Currency & FX",sub:"USD primary · 12 currencies enabled"},
                {ico:"🤝",lbl:"Linked Accounts",sub:"4 accounts · 2 brokerages"},
              ]},
              {sec:"Support",items:[
                {ico:"📧",lbl:"Email Support",sub:"Infoswiftibn@yahoo.com",col:T.blue},
                {ico:"📞",lbl:"Private Banking Line",sub:"+1 (888) SIB-WIRE · 24/7"},
                {ico:"💬",lbl:"Secure Live Chat",sub:"Connect with a Wealth Advisor"},
                {ico:"ℹ️",lbl:"App Version",sub:"SIB Digital v8.4.2 (2026)"},
              ]},
            ].map(g=>(
              <div key={g.sec} style={{marginBottom:16}}>
                <div style={{color:T.textSm,fontSize:10,fontWeight:700,letterSpacing:1.5,marginBottom:8,paddingLeft:4}}>{g.sec.toUpperCase()}</div>
                <div className="sib-card">
                  {g.items.map((r,i)=>(
                    <div key={r.lbl} style={{display:"flex",alignItems:"center",padding:"15px 20px",borderBottom:i<g.items.length-1?`1px solid ${T.surface}`:"none",cursor:"pointer"}}>
                      <span style={{fontSize:22,marginRight:14}}>{r.ico}</span>
                      <div style={{flex:1}}>
                        <div style={{color:T.text,fontSize:13,fontWeight:600}}>{r.lbl}</div>
                        <div style={{color:r.col||T.textSm,fontSize:11,marginTop:2}}>{r.sub}</div>
                      </div>
                      <span style={{color:T.silver,fontSize:18}}>›</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

      {/* ══════════════════════════════════════
          BOTTOM NAV
      ══════════════════════════════════════ */}
      <div style={{position:"sticky",bottom:0,background:"#fff",borderTop:`1px solid ${T.border}`,display:"flex",justifyContent:"space-around",padding:"6px 0 10px",boxShadow:"0 -4px 24px rgba(0,20,80,.08)",zIndex:100}}>
        {[
          {id:"dashboard",ico:"🏠",lbl:"Home"},
          {id:"transactions",ico:"📋",lbl:"Activity"},
        ].map(n=>(
          <button key={n.id} className={`nav-btn ${tab===n.id?"active":""}`} onClick={()=>setTab(n.id)}>
            <span style={{fontSize:22}}>{n.ico}</span>{n.lbl}
          </button>
        ))}

        {/* Centre FAB */}
        <button onClick={()=>{resetTransfer();setTab("transfer");}} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2,border:"none",background:"none",cursor:"pointer",padding:"0 12px",fontFamily:"'DM Sans',sans-serif"}}>
          <div style={{width:54,height:54,borderRadius:"50%",background:`linear-gradient(135deg,${T.navy},${T.navyMid},${T.blue})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:24,boxShadow:`0 6px 24px rgba(0,40,128,.45)`,marginTop:-20,border:"3px solid #EEF2FA"}}>📤</div>
          <span style={{fontSize:10,color:T.navy,fontWeight:700,marginTop:1}}>Transfer</span>
        </button>

        {[
          {id:"cards",ico:"💳",lbl:"Cards"},
          {id:"settings",ico:"⚙️",lbl:"Settings"},
        ].map(n=>(
          <button key={n.id} className={`nav-btn ${tab===n.id?"active":""}`} onClick={()=>setTab(n.id)}>
            <span style={{fontSize:22}}>{n.ico}</span>{n.lbl}
          </button>
        ))}
      </div>
    </div>
  );
}
