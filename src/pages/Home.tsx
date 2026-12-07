import { useEffect, useMemo, useState } from "react";
import { supabase } from "../src/supabase";
import { Activity, CalendarDays, CarFront, Gauge, Wrench, TriangleAlert, ShieldCheck, LogOut, ClipboardCheck, FileText, CheckCircle2, Plus, RefreshCw, Users, Search, Lock, Trash2 } from "lucide-react";

type User = { id:string; email?:string; user_metadata?:{display_name?:string} };
type Row = Record<string, any>;
const TABS = [
 ["dashboard","Dashboard",Activity],["fleet","Fleet count",CarFront],["maintenance","Maintenance",Wrench],
 ["events","Events",CalendarDays],["reports","Cart reports",Gauge],["issues","Staff issues",TriangleAlert],["daily","Daily checklists",ClipboardCheck],
 ["quiet","When it’s not busy",FileText],["signoff","Staff sign-off",ShieldCheck]
] as const;
const OPEN = [
 ["clock_in","Clock in"],["radio_keys","Get radio and keys"],["gates_lights","Unlock the gates and turn on the lights"],
 ["garbage_check","Check that the garbage has been taken out"],["cart_walk","Walk through the cart area and identify carts that were not plugged in"],
 ["working_chargers","Put unplugged carts on a working charger"],["pull_carts","Pull all carts needed for the day"],
 ["podiums_up","Bring up the podiums"],["range_baskets","Pick up driving range baskets every 30 minutes throughout the shift"],
 ["empty_robbie","Empty Robbie"],["wash_balls","Wash the golf balls"]
] as const;
const CLOSE = [
 ["handover","Talk with opening staff during shift changeover"],["clean_carts","Clean golf carts"],["restock","Restock supplies"],
 ["range_baskets","Pick up driving range baskets every 30 minutes throughout the shift"],["podiums_down","Bring down the podiums"],
 ["garbage_out","Take out the garbage"],["empty_robbie","Empty Robbie"],["wash_balls","Wash the golf balls"],
 ["plug_carts","Plug in all golf carts and make sure they are connected to working chargers"]
] as const;
const QUIET = [
 ["rental_clubs","Clean rental golf clubs"],["washbay","Clean the washbay"],["lost_found","Organize lost and found"],
 ["cart_barn","Organize the cart barn"],["range_mats","Sweep range mats"],["property_garbage","Pick up garbage around the property"],
 ["supplies","Restock supplies"],["chargers","Check golf cart chargers and cords"],["blacktop","Sweep or blow off the blacktop"],
 ["staff_areas","Tidy up staff areas"],["seed_sand","Fill seed and sand bottles"],["rickshaws","Check for broken rickshaws"]
] as const;
const QUIET_DOC = QUIET.map(x=>x[1]);
const today = () => { const d=new Date(); return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10); };
const errText = (e:any) => e?.message || "Something went wrong. Please try again.";

export default function Home(){
 const [user,setUser]=useState<User|null>(null),[profile,setProfile]=useState<Row|null>(null),[loading,setLoading]=useState(true);
 const [tab,setTab]=useState<string>("dashboard"),[authMode,setAuthMode]=useState<"login"|"signup">("login");
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[displayName,setDisplayName]=useState("");
 const [notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
 const [date,setDate]=useState(today()),[shift,setShift]=useState<"opening"|"closing">("opening");
 const [carts,setCarts]=useState<Row[]>([]),[events,setEvents]=useState<Row[]>([]),[issues,setIssues]=useState<Row[]>([]);
 const [tasks,setTasks]=useState<Row[]>([]),[logs,setLogs]=useState<Row[]>([]),[profiles,setProfiles]=useState<Row[]>([]);
 const [completions,setCompletions]=useState<Row[]>([]),[signoffs,setSignoffs]=useState<Row[]>([]),[signing,setSigning]=useState<string>("");
 const [filter,setFilter]=useState(""),[eventName,setEventName]=useState(""),[eventType,setEventType]=useState("Tournament"),[eventDate,setEventDate]=useState(today()),[participants,setParticipants]=useState("0"),[extraBins,setExtraBins]=useState("0");
 const [issueTarget,setIssueTarget]=useState<"cart"|"charger">("cart"),[issueCart,setIssueCart]=useState("1"),[issueCharger,setIssueCharger]=useState("1"),[issueCategory,setIssueCategory]=useState("Battery / Electrical"),[issuePriority,setIssuePriority]=useState("Normal"),[issueDescription,setIssueDescription]=useState("");
 const [taskId,setTaskId]=useState(""),[selectedCarts,setSelectedCarts]=useState<number[]>([]);

 const loadData=async()=>{
  if(!user)return;
  const results=await Promise.all([
   supabase.from("carts").select("*").order("cart_number"),
   supabase.from("events").select("*").order("event_date"),
   supabase.from("issues").select("*").order("created_at",{ascending:false}),
   supabase.from("maintenance_tasks").select("*").order("name"),
   supabase.from("maintenance_logs").select("*").order("completed_at",{ascending:false}).limit(500),
   supabase.from("profiles").select("*").order("display_name"),
   supabase.from("daily_checklist_completions").select("*").eq("work_date",date),
   supabase.from("shift_signoffs").select("*").eq("work_date",date)
  ]);
  const [a,b,c,d,e,f,g,h]=results;
  const failure=results.find(x=>x.error);
  if(failure?.error){setNotice("Data loading issue: "+failure.error.message);return;}
  setCarts(a.data||[]);setEvents(b.data||[]);setIssues(c.data||[]);setTasks(d.data||[]);setLogs(e.data||[]);setProfiles(f.data||[]);setCompletions(g.data||[]);setSignoffs(h.data||[]);
  if(!taskId && d.data?.length)setTaskId(d.data[0].id);
 };
 useEffect(()=>{
  let alive=true;
  supabase.auth.getSession().then(({data})=>{if(!alive)return;setUser(data.session?.user as User||null);setLoading(false);});
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{setUser(session?.user as User||null);setLoading(false);});
  return()=>{alive=false;subscription.unsubscribe();};
 },[]);
 useEffect(()=>{if(user){supabase.from("profiles").select("*").eq("id",user.id).maybeSingle().then(({data})=>setProfile(data));}},[user]);
 useEffect(()=>{if(user){loadData();}},[user,date]);
 const refresh=async()=>{setNotice("");await loadData();};
 const auth=async(e:any)=>{e.preventDefault();setBusy(true);setNotice("");
  try{
   if(authMode==="login"){const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;}
   else {const {data,error}=await supabase.auth.signUp({email,password,options:{data:{display_name:displayName}}});if(error)throw error;setNotice(data.session?"Account created.":"Account created. Check your email to confirm it, then sign in.");}
  }catch(e){setNotice(errText(e));}finally{setBusy(false);}
 };
 const signOut=async()=>{await supabase.auth.signOut();setProfile(null);setNotice("");};
 const doTask=async(shiftKey:string,listKey:string,key:string,checked:boolean)=>{
  if(!user)return;setNotice("");
  if(checked){const {error}=await supabase.from("daily_checklist_completions").insert({work_date:date,shift:shiftKey,checklist_key:listKey,task_key:key,completed_by:user.id});if(error){setNotice(error.message);return;}}
  else {const {error}=await supabase.from("daily_checklist_completions").delete().eq("work_date",date).eq("shift",shiftKey).eq("checklist_key",listKey).eq("task_key",key);if(error){setNotice(error.message);return;}}
  await refresh();
 };
 const complete=(s:string,k:string,key:string)=>completions.some(x=>x.shift===s&&x.checklist_key===k&&x.task_key===key);
 const signSlot=async(s:"opening"|"closing",slot:number)=>{
  if(!user)return;
  const key=s+":"+slot;
  if(signing)return;
  setSigning(key);setNotice("");
  const name=profile?.display_name||user.user_metadata?.display_name||user.email||"Staff";
  try{
   const {data,error}=await supabase.from("shift_signoffs")
    .insert({work_date:date,shift:s,slot,employee_id:user.id,employee_name:name})
    .select("*").single();
   if(error)throw error;
   if(data)setSignoffs(old=>[...old.filter(x=>!(x.shift===s&&x.slot===slot)),data]);
   setNotice("Shift sign-off saved.");
  }catch(e:any){
   setNotice(errText(e));
  }finally{setSigning("");}
 };
 const addEvent=async(e:any)=>{e.preventDefault();const {error}=await supabase.from("events").insert({name:eventName,event_type:eventType,event_date:eventDate,participants:Number(participants),extra_bins:Number(extraBins),created_by:user?.id});if(error)setNotice(error.message);else{setEventName("");setNotice("Event added.");await refresh();}};
 const deleteEvent=async(id:string)=>{if(!confirm("Delete this event?"))return;const {error}=await supabase.from("events").delete().eq("id",id);setNotice(error?error.message:"Event deleted.");await refresh();};
 const updateCart=async(n:number,status:string)=>{const {error}=await supabase.from("carts").update({status,updated_at:new Date().toISOString()}).eq("cart_number",n);if(error){setNotice(error.message);return;}await supabase.from("fleet_history").insert({cart_number:n,old_status:carts.find(c=>c.cart_number===n)?.status||"available",new_status:status,changed_by:user?.id});await refresh();};
 const completeMaintenance=async()=>{if(!taskId||!selectedCarts.length)return;const rows=selectedCarts.map(n=>({cart_number:n,task_id:taskId,completed_by:user?.id,completed_at:date}));const {error}=await supabase.from("maintenance_logs").insert(rows);if(error)setNotice(error.message);else{setSelectedCarts([]);setNotice("Maintenance completion saved.");await refresh();}};
 const addIssue=async(e:any)=>{e.preventDefault();const {error}=await supabase.from("issues").insert({cart_number:issueTarget==="cart"?Number(issueCart):null,charger_number:issueTarget==="charger"?Number(issueCharger):null,category:issueTarget==="charger"?"Charger":issueCategory,priority:issuePriority,description:issueDescription,reported_by_name:profile?.display_name||user?.email,created_by:user?.id});if(error)setNotice(error.message);else{setIssueDescription("");setNotice(issueTarget==="charger"?"Charger issue reported.":"Cart issue reported.");await refresh();}};
 const resolveIssue=async(id:string)=>{const {error}=await supabase.from("issues").update({status:"resolved",resolved_at:new Date().toISOString()}).eq("id",id);setNotice(error?error.message:"Issue marked resolved.");await refresh();};
 const changeRole=async(id:string,role:string)=>{const {error}=await supabase.from("profiles").update({role}).eq("id",id);setNotice(error?error.message:"Staff role updated.");await refresh();};
 const cartCount=carts.filter(c=>c.status!=="maintenance").length,maintenance=carts.filter(c=>c.status==="maintenance").length,down=carts.filter(c=>c.status==="out_of_service").length;
 const title=TABS.find(t=>t[0]===tab)?.[1]||"Dashboard";
 const shiftReady=(s:"opening"|"closing")=>(s==="opening"?OPEN:CLOSE).every(x=>complete(s,s,x[0]));
 const renderChecklist=(list:readonly (readonly [string,string])[],s:string,k:string)=> <section className="card"><div className="split-label"><h2>{k==="opening"?"Opening procedures":k==="closing"?"Closing procedures":k==="quiet"?"When it’s not busy":k==="driving_range"?"Driving Range club cleaner":"Blacktop club cleaner"}</h2><b>{list.filter((x:any)=>complete(s,k,x[0])).length}/{list.length} complete</b></div><div className="progress-line"><div style={{width:(100*list.filter((x:any)=>complete(s,k,x[0])).length/Math.max(list.length,1))+"%"}}/></div>{list.map((x:any)=><label key={x[0]} className="list-row" style={{justifyContent:"flex-start",cursor:"pointer"}}><input type="checkbox" checked={complete(s,k,x[0])} onChange={e=>doTask(s,k,x[0],e.target.checked)} style={{width:18,height:18,accentColor:"#8dbb43"}}/><span style={{textDecoration:complete(s,k,x[0])?"line-through":"none",color:complete(s,k,x[0])?"#78858c":"inherit"}}>{x[1]}</span></label>)}</section>;

 if(loading)return <div className="center"><div className="spinner"/></div>;
 if(!user)return <main className="auth-shell"><form className="auth-card stack" onSubmit={auth}><div className="brand-mark">⛳</div><div className="eyebrow">BLUE DEVIL · OUTSIDE SERVICES</div><h1>Outside Services Hub</h1><p className="muted">Sign in to access staff operations, checklists and shift sign-offs.</p>{authMode==="signup"&&<label className="field">Your name<input required value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="First and last name"/></label>}<label className="field">Email<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com"/></label><label className="field">Password<input required minLength={6} type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters"/></label><button className="primary" disabled={busy}>{busy?"Please wait…":authMode==="login"?"Sign in":"Create account"}</button><button type="button" className="text-button" onClick={()=>{setAuthMode(authMode==="login"?"signup":"login");setNotice("");}}>{authMode==="login"?"Need an account? Create one":"Already have an account? Sign in"}</button>{notice&&<div className="notice">{notice}</div>}<p className="tiny muted">New accounts are created as staff. An administrator can promote approved supervisors.</p></form></main>;

 return <main className="app-shell">
  <header className="topbar"><div className="brand-lockup"><div className="brand-mark small-mark">⛳</div><div><strong>Outside Services Hub</strong><div className="eyebrow">BLUE DEVIL GOLF CLUB</div></div></div><div className="top-actions"><span className="user-label">{profile?.display_name||user.email}</span>{profile?.role==="admin"&&<span className="admin-chip"><ShieldCheck size={13}/> ADMIN</span>}<button className="icon-btn" onClick={signOut}><LogOut size={15}/> Sign out</button></div></header>
  <nav className="mobile-tabs">{TABS.map(([id,label,Icon])=><button key={id} className={tab===id?"active":""} onClick={()=>setTab(id)}><Icon size={17}/>{label}</button>)}</nav>
  <div className="layout"><aside className="sidebar">{TABS.map(([id,label,Icon])=><button key={id} className={tab===id?"active":""} onClick={()=>setTab(id)}><Icon size={17}/>{label}</button>)}{profile?.role==="admin"&&<div className="tiny muted" style={{padding:12}}>Administrator access</div>}</aside>
  <section className="content"><div className="page-heading"><div><div className="eyebrow">BLUE DEVIL · OUTSIDE SERVICES</div><h1>{title}</h1><p className="muted">Daily operations · {date}</p></div><div className="flex gap-2 items-center"><input aria-label="Work date" type="date" value={date} onChange={e=>setDate(e.target.value)} className="search" style={{width:145,margin:0}}/><button className="secondary compact" onClick={refresh}><RefreshCw size={14}/> Refresh</button></div></div>
  {notice&&<div className="notice dismiss" onClick={()=>setNotice("")}>{notice} <span>×</span></div>}
  {tab==="dashboard"&&<div className="stack"><div className="fleet-hero"><div><span>GOLF CART FLEET</span><h2>{carts.length} <small>total carts</small></h2><p>Live fleet overview</p></div><CarFront size={58}/></div><div className="stats-grid"><div className="stat"><div className="stat-label">Cart count</div><strong>{cartCount}</strong><small>Only carts in maintenance are excluded</small></div><div className="stat"><div className="stat-label">In maintenance</div><strong>{maintenance}</strong></div><div className="stat"><div className="stat-label">Out of service</div><strong>{down}</strong></div><div className="stat"><div className="stat-label">Open issues</div><strong>{issues.filter(x=>x.status==="open").length}</strong></div></div><div className="two-col"><section className="card"><h2>Today's shift sign-offs</h2>{(["opening","closing"] as const).map(s=><div className="list-row" key={s}><div><b>{s==="opening"?"Opening":"Closing"} shift</b><small>{signoffs.filter(x=>x.shift===s).length}/2 employees signed</small></div><span className={"tag "+(signoffs.filter(x=>x.shift===s).length===2?"green":"amber")}>{signoffs.filter(x=>x.shift===s).length===2?"Complete":"Pending"}</span></div>)}</section><section className="card"><h2>Upcoming events</h2>{events.filter(x=>x.event_date>=date).slice(0,4).map(x=><div className="list-row" key={x.id}><div><b>{x.name}</b><small>{x.event_date} · {x.participants} participants</small></div><CalendarDays size={17}/></div>)}{!events.some(x=>x.event_date>=date)&&<p className="empty">No upcoming events scheduled.</p>}</section></div><section className="card"><h2>Recent cart issues</h2>{issues.filter(x=>x.status==="open").slice(0,5).map(x=><div className="list-row" key={x.id}><div><b>{x.charger_number?`Charger ${x.charger_number}`:`Cart ${x.cart_number}`} · {x.category}</b><small>{x.description}</small></div><span className={"tag "+(x.priority==="Urgent"?"red":x.priority==="High"?"amber":"green")}>{x.priority}</span></div>)}{!issues.some(x=>x.status==="open")&&<p className="empty">No open cart issues.</p>}</section></div>}
  {tab==="fleet"&&<section className="card"><h2>Fleet status · carts 1–83</h2><p className="tiny muted">Choose a cart to change its current status.</p><input className="search" placeholder="Search cart number…" value={filter} onChange={e=>setFilter(e.target.value)}/><div className="cart-grid">{carts.filter(c=>String(c.cart_number).includes(filter)).map(c=><div key={c.cart_number} className={"cart-tile "+(c.status==="out_of_service"?"out_of_service":c.status)} style={{display:"flex",flexDirection:"column",gap:5,alignItems:"center"}}><b>{c.cart_number}</b><select aria-label={"Cart "+c.cart_
