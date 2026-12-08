"use client";
import {useCallback,useEffect,useMemo,useState} from "react";import {useRouter} from "next/navigation";import {Plus,Share2,MapPin,Trash2,LogOut,ArrowUp,ArrowDown} from "lucide-react";import {splitAmount,simplifyDebts} from "@/lib/money";
type Trip={_id:string;name:string;origin:string;destination:string;startDate:string;endDate:string;currency:string;joinCode:string;members:any[];expenses:any[];stops:any[];updatedAt?:string};

interface WorkspaceProps {
  user: {
    id: string;
    email: string;
    name: string;
  };
}

const toDateKey = (value: string | Date) => {
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
};

export default function Workspace({ user }: WorkspaceProps) {const router=useRouter();const [trips,T]=useState<Trip[]>([]),[tripId,I]=useState(""),[trip,Q]=useState<Trip|null>(null),[tab,A]=useState("Overview"),[modal,D]=useState(""),[busy,B]=useState(false),[note,N]=useState(""),[form,F]=useState({name:"",origin:"",destination:"",startDate:"",endDate:"",currency:"INR"}),[code,C]=useState(""),[ex,X]=useState({title:"",amount:"",category:"Food",paidBy:"",date:new Date().toISOString().slice(0,10),fixed:false,allowEarlierMembers:false,participants:[] as string[],mode:"equal",exactShares:{} as Record<string,string>}),[stop,U]=useState({name:"",arrivalAt:"",departureAt:"",duration:"",notes:"",modeFromPrevious:"Car / cab"}),[editingStop,ES]=useState<any>(null);
const say=(s:string)=>{N(s);setTimeout(()=>N(""),3500)};
const api=async(url:string,options:RequestInit={})=>{const res=await fetch(url,{...options,headers:{"Content-Type":"application/json",...(options.headers||{})}});const data=await res.json();if(!res.ok)throw new Error(data.error||"Request failed");return data};
const refresh=useCallback(async(selectId?:string)=>{try{const d=await api("/api/trips");T(d.trips);const chosen=d.trips.find((x:Trip)=>x._id===(selectId||tripId))||d.trips[0];if(chosen){I(chosen._id);Q(chosen)}else{I("");Q(null)}}catch(e:any){say(e.message)}},[tripId]);
useEffect(()=>{refresh()},[]);
useEffect(()=>{if(!tripId)return;const timer=setInterval(async()=>{try{const d=await api(`/api/trips/${tripId}`);Q(d.trip);T(old=>old.map(t=>t._id===tripId?d.trip:t))}catch{}},5000);return()=>clearInterval(timer)},[tripId]);
async function create(e:React.FormEvent){e.preventDefault();B(true);try{const d=await api("/api/trips",{method:"POST",body:JSON.stringify(form)});D("");await refresh(d.trip._id);say("Trip created")}catch(e:any){say(e.message)}finally{B(false)}}
async function join(e:React.FormEvent){e.preventDefault();B(true);try{const d=await api("/api/trips/join",{method:"POST",body:JSON.stringify({code})});D("");C("");await refresh(d.tripId);say("Joined trip")}catch(e:any){say(e.message)}finally{B(false)}}
async function invite(){if(!trip)return;try{const d=await api("/api/invites/create",{method:"POST",body:JSON.stringify({tripId:trip._id})});await navigator.clipboard.writeText(d.url);say("One-time invitation link copied (72-hour expiry)")}catch(e:any){say(e.message)}}
async function addExpense(e:React.FormEvent){e.preventDefault();if(!trip)return;const expenseDate=toDateKey(ex.date);const eligible=trip.members.filter(m=>{const joined=toDateKey(m.joinedAt);const left=m.leftAt?toDateKey(m.leftAt):"";return (!joined||joined<=expenseDate)&&(!left||left>=expenseDate)});const ids=ex.participants.length?ex.participants:eligible.map(m=>m.userId);if(!ids.length){say("Select participants");return}let shares:any[];try{shares=ex.mode==="equal"?splitAmount(Number(ex.amount),ids.map(id=>({id}))):splitAmount(Number(ex.amount),ids.map(id=>({id,exact:Number(ex.exactShares[id]||0)})),"exact")}catch(err:any){say(err.message);return}B(true);try{await api(`/api/trips/${trip._id}/expenses`,{method:"POST",body:JSON.stringify({title:ex.title,amount:Number(ex.amount),category:ex.category,date:ex.date,paidBy:ex.paidBy||user.id,participants:ids,shares,isFixed:ex.fixed,allowEarlierMembers:ex.allowEarlierMembers})});D("");await refresh(trip._id);say("Expense saved")}catch(e:any){say(e.message)}finally{B(false)}}
async function saveStop(e:React.FormEvent){e.preventDefault();if(!trip)return;const stops=[...trip.stops];if(editingStop){const i=stops.findIndex((s:any)=>s._id===editingStop._id);stops[i]={...editingStop,...stop}}else stops.push({...stop,_id:undefined});try{const d=await api(`/api/trips/${trip._id}/stops`,{method:"PUT",body:JSON.stringify({stops})});Q({...trip,stops:d.stops});T(old=>old.map(t=>t._id===trip._id?{...t,stops:d.stops}:t));D("");ES(null);U({name:"",arrivalAt:"",departureAt:"",duration:"",notes:"",modeFromPrevious:"Car / cab"});say("Route saved")}catch(e:any){say(e.message)}}
async function editStop(s:any){ES(s);U({name:s.name,arrivalAt:s.arrivalAt||"",departureAt:s.departureAt||"",duration:s.duration||"",notes:s.notes||"",modeFromPrevious:s.modeFromPrevious||"Car / cab"});D("stop")}
async function reorder(i:number,delta:number){if(!trip)return;const stops=[...trip.stops];const j=i+delta;if(j<0||j>=stops.length)return;[stops[i],stops[j]]=[stops[j],stops[i]];try{const d=await api(`/api/trips/${trip._id}/stops`,{method:"PUT",body:JSON.stringify({stops})});Q({...trip,stops:d.stops});T(old=>old.map(t=>t._id===trip._id?{...t,stops:d.stops}:t))}catch(e:any){say(e.message)}}
async function leaveMember(userId:string,status:string){try{await api(`/api/trips/${trip!._id}/members`,{method:"PATCH",body:JSON.stringify({userId,status})});await refresh(trip!._id)}catch(e:any){say(e.message)}}
async function logout(){await fetch("/api/auth/logout",{method:"POST"});router.push("/login");router.refresh()}
async function deleteTrip(tripToDelete: Trip) {
  const confirmed = window.confirm(
    `Delete "${tripToDelete.name}" permanently? This removes its expenses, route stops, members and invitations. This cannot be undone.`
  );
  if (!confirmed) return;
  try {
    B(true);
    await api(`/api/trips/${tripToDelete._id}`, { method: "DELETE" });
    const remaining = trips.filter((t) => t._id !== tripToDelete._id);
    T(remaining);
    if (tripId === tripToDelete._id) {
      I(remaining[0]?._id || "");
      Q(remaining[0] || null);
      A("Overview");
    }
    say("Trip deleted");
  } catch (e: any) {
    say(e.message || "Could not delete trip");
  } finally {
    B(false);
  }
}
const money=(v:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:trip?.currency||"INR",maximumFractionDigits:2}).format(v);
const balances=useMemo(()=>{if(!trip)return[];const b:Record<string,any>={};trip.members.forEach(m=>b[m.userId]={userId:m.userId,name:m.name,balance:0});trip.expenses.forEach((e:any)=>{if(b[e.paidBy])b[e.paidBy].balance+=Number(e.amount);(e.shares||[]).forEach((s:any)=>{if(b[s.userId])b[s.userId].balance-=Number(s.amount)})});return Object.values(b)},[trip]);
const settlements=simplifyDebts(balances);
return <main className="min-h-screen"><header className="h-[70px] bg-white border-b flex justify-between items-center px-5 md:px-8"><a href="/app" className="font-extrabold text-xl">trip<span className="text-[#4b9875]">split</span></a><div className="flex gap-3 items-center text-sm"><span className="hidden sm:block muted">{user.name||user.email}</span><button className="btn btn-light" onClick={logout}><LogOut size={15}/> Sign out</button></div></header><div className="max-w-7xl mx-auto p-4 md:p-8"><div className="flex flex-wrap justify-between gap-3 mb-7"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#4b8067]">TRIPSPLIT WORKSPACE</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight">Your trips, together.</h1><p className="mt-1 text-sm muted">Plan routes, track shared costs and settle up in one place.</p></div><div className="flex gap-2"><button className="btn btn-light" onClick={()=>D("join")}>Join trip</button><button className="btn btn-primary" onClick={()=>D("create")}><Plus size={16}/> Create trip</button></div></div>
{trips.length > 0 && (
  <section className="mb-7">
    <div className="mb-3 flex items-center justify-between">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider muted">Your trips</p>
        <p className="text-sm muted">Select a trip to view its workspace</p>
      </div>
      <span className="pill">{trips.length} {trips.length === 1 ? "trip" : "trips"}</span>
    </div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {trips.map((t) => {
        const isAdmin = t.members.some((m) => m.userId === user.id && m.role === "admin");
        const selected = tripId === t._id;
        return (
          <div key={t._id} className={`trip-card ${selected ? "trip-card-active" : ""}`}>
            <button
              type="button"
              onClick={() => { I(t._id); Q(t); A("Overview"); }}
              className="min-w-0 flex-1 text-left"
            >
              <span className="block truncate font-extrabold">{t.name}</span>
              <span className="mt-1 block truncate text-xs muted">{t.origin} → {t.destination}</span>
              <span className="mt-2 block text-xs font-semibold text-[#39785d]">{t.members.length} members · {t.expenses.length} expenses</span>
            </button>
            {isAdmin && (
              <button
                type="button"
                title={`Delete ${t.name}`}
                aria-label={`Delete ${t.name}`}
                disabled={busy}
                onClick={() => deleteTrip(t)}
                className="icon-danger"
              >
                <Trash2 size={17} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  </section>
)}
{!trip?<div className="panel p-10 text-center"><h2 className="text-2xl font-extrabold">Your next trip starts here</h2><p className="muted mt-2">Create a trip or join your friends with a code.</p><button className="btn btn-primary mt-5" onClick={()=>D("create")}>Create trip</button></div>:<><div className="flex flex-wrap justify-between items-end mb-6 gap-3"><div><span className="pill">Shared trip · refreshes every 5 seconds</span><h2 className="text-3xl font-extrabold mt-2">{trip.name}</h2><p className="muted text-sm">{trip.origin} → {trip.destination} · {trip.startDate} to {trip.endDate}</p><p className="text-xs muted mt-1">Join code: <b>{trip.joinCode}</b></p></div><button className="btn btn-light" onClick={invite}><Share2 size={16}/> Invite members</button></div><div className="flex flex-wrap gap-2 mb-5">{["Overview","Route","Expenses","Balances","Members"].map(t=><button key={t} onClick={()=>A(t)} className={`rounded-xl px-4 py-2 text-sm font-bold ${tab===t?"bg-[#e5f2e9] text-[#1d5b48]":"bg-white border"}`}>{t}</button>)}</div>
{tab==="Overview"&&<div className="grid md:grid-cols-3 gap-4"><div className="panel p-5"><p className="muted text-sm">Total expenses</p><b className="text-3xl">{money(trip.expenses.reduce((s:number,e:any)=>s+Number(e.amount),0))}</b></div><div className="panel p-5"><p className="muted text-sm">Active members</p><b className="text-3xl">{trip.members.filter(m=>m.status==="active").length}</b></div><div className="panel p-5"><p className="muted text-sm">Route stops</p><b className="text-3xl">{trip.stops.length}</b></div><div className="panel p-6 md:col-span-2"><h3 className="font-extrabold text-lg">Latest expenses</h3>{trip.expenses.slice(-5).reverse().map((e:any)=><div key={e._id} className="flex justify-between py-3 border-b text-sm"><span>{e.title} <small className="muted">{e.category}</small></span><b>{money(e.amount)}</b></div>)}</div><div className="panel p-6"><h3 className="font-extrabold">Your crew</h3>{trip.members.map(m=><p key={m.userId} className="py-2 text-sm">{m.name} <span className="pill float-right">{m.role}</span></p>)}</div></div>}
{tab==="Route"&&<div className="panel p-6"><div className="flex justify-between"><div><h3 className="text-xl font-extrabold">Route planner</h3><p className="muted text-sm">Add, edit, delete and reorder stops. Everyone sees updates on refresh.</p></div><button className="btn btn-primary" onClick={()=>{ES(null);U({name:"",arrivalAt:"",departureAt:"",duration:"",notes:"",modeFromPrevious:"Car / cab"});D("stop")}}><Plus size={16}/> Add stop</button></div>{trip.stops.map((s:any,i:number)=><div key={s._id}><div className="flex gap-3 items-center p-4 bg-[#f8faf7] rounded-xl mt-3"><MapPin className="text-[#39815f]"/><div className="flex-1"><b>{s.name}</b><p className="muted text-xs">{s.arrivalAt&&`Arrive ${s.arrivalAt}`} {s.duration&&"· "+s.duration} {s.notes&&"· "+s.notes}</p></div><button onClick={()=>editStop(s)} className="text-xs font-bold">Edit</button><button onClick={()=>reorder(i,-1)} title="Move up"><ArrowUp size={16}/></button><button onClick={()=>reorder(i,1)} title="Move down"><ArrowDown size={16}/></button><button onClick={async()=>{const next=trip.stops.filter((_:any,j:number)=>j!==i);try{const d=await api(`/api/trips/${trip._id}/stops`,{method:"PUT",body:JSON.stringify({stops:next})});Q({...trip,stops:d.stops});T(old=>old.map(t=>t._id===trip._id?{...t,stops:d.stops}:t))}catch(e:any){say(e.message)}}} title="Remove" className="text-red-500"><Trash2 size={16}/></button></div>{i<trip.stops.length-1&&<p className="ml-12 py-2 text-xs muted">↓ {trip.stops[i+1].modeFromPrevious||"Travel leg"}</p>}</div>)}</div>}
{tab==="Expenses"&&<div className="panel p-6"><div className="flex justify-between"><h3 className="text-xl font-extrabold">Expenses</h3><button className="btn btn-primary" onClick={()=>{X({...ex,paidBy:user.id,participants:trip.members.filter(m=>m.status==="active").map(m=>m.userId)});D("expense")}}><Plus size={16}/> Add expense</button></div>{trip.expenses.map((e:any)=><div key={e._id} className="flex justify-between py-4 border-b text-sm"><span><b>{e.title}</b><small className="block muted">{e.category} · {e.date} · paid by {trip.members.find(m=>m.userId===e.paidBy)?.name||"member"}</small><small className="muted">Split: {e.shares.map((s:any)=>trip.members.find(m=>m.userId===s.userId)?.name||"member").join(", ")}</small></span><b>{money(e.amount)}</b></div>)}</div>}
{tab==="Balances"&&<div className="grid md:grid-cols-2 gap-4"><div className="panel p-6"><h3 className="font-extrabold text-xl">Member balances</h3>{balances.map((b:any)=><p key={b.userId} className="py-3 border-b flex justify-between"><b>{b.name}</b><b className={b.balance>=0?"text-green-700":"text-red-500"}>{b.balance>=0?"+":"−"}{money(Math.abs(b.balance))}</b></p>)}</div><div className="panel p-6"><h3 className="font-extrabold text-xl">Suggested settlements</h3>{settlements.map((s:any,i:number)=><p key={i} className="p-3 bg-[#f7f9f6] rounded-xl mt-3 text-sm"><b>{s.fromName}</b> pays <b>{s.toName}</b><strong className="float-right">{money(s.amount)}</strong></p>)}</div></div>}
{tab==="Members"&&<div className="panel p-6"><h3 className="text-xl font-extrabold">Trip members</h3>{trip.members.map(m=><div key={m.userId} className="py-4 border-b flex gap-3 items-center"><span className="w-9 h-9 bg-[#eaf4ed] rounded-full grid place-items-center">{m.name[0]}</span><b>{m.name}</b><span className="pill ml-auto">{m.role}</span><small className="muted">{m.status}</small>{trip.members.some(x=>x.userId===user.id&&x.role==="admin")&&m.userId!==user.id&&<button className="text-xs text-red-600" onClick={()=>leaveMember(m.userId,m.status==="active"?"left":"active")}>{m.status==="active"?"Mark left":"Reactivate"}</button>}</div>)}</div>}</>}
{modal&&<div className="fixed inset-0 bg-black/40 z-50 grid place-items-center p-4" onClick={()=>D("")}><div className="panel p-6 w-full max-w-lg max-h-[90vh] overflow-auto" onClick={e=>e.stopPropagation()}><div className="flex justify-between mb-5"><h2 className="font-extrabold text-xl">{modal==="create"?"Create trip":modal==="join"?"Join trip":modal==="expense"?"Add expense":"Route stop"}</h2><button onClick={()=>D("")}>✕</button></div>
{modal==="create"&&<form onSubmit={create} className="space-y-3">{[["name","Trip name"],["origin","Origin"],["destination","Destination"]].map(([k,l])=><label className="block text-sm font-bold" key={k}>{l}<input required className="field mt-1" value={(form as any)[k]} onChange={e=>F({...form,[k]:e.target.value})}/></label>)}<div className="grid grid-cols-2 gap-3">{(["startDate","endDate"] as const).map(k=><label className="text-sm font-bold" key={k}>{k==="startDate"?"Start":"End"} date<input required type="date" className="field mt-1" value={form[k]} onChange={e=>F({...form,[k]:e.target.value})}/></label>)}</div><label className="block text-sm font-bold">Currency<select className="field mt-1" value={form.currency} onChange={e=>F({...form,currency:e.target.value})}>{["INR","USD","EUR","GBP","AED","SGD"].map(x=><option key={x}>{x}</option>)}</select></label><button className="btn btn-primary w-full" disabled={busy}>Create trip</button></form>}
{modal==="join"&&<form onSubmit={join}><p className="muted text-sm mb-3">Enter the join code from a trip member.</p><input className="field uppercase" required value={code} onChange={e=>C(e.target.value)} placeholder="JOIN CODE"/><button className="btn btn-primary w-full mt-4" disabled={busy}>Join trip</button></form>}
{modal==="expense"&&trip&&(()=>{const isTripAdmin=trip.members.some(m=>m.userId===user.id&&m.role==="admin");const expenseDate=toDateKey(ex.date);const visibleMembers=ex.allowEarlierMembers&&isTripAdmin?trip.members:trip.members.filter(m=>{const joined=toDateKey(m.joinedAt);const left=m.leftAt?toDateKey(m.leftAt):"";return (!joined||joined<=expenseDate)&&(!left||left>=expenseDate)});return <form onSubmit={addExpense} className="space-y-3"><label className="block text-sm font-bold">Title<input required className="field mt-1" value={ex.title} onChange={e=>X({...ex,title:e.target.value})}/></label><div className="grid grid-cols-2 gap-3"><label className="text-sm font-bold">Amount<input required type="number" min="0.01" step="0.01" className="field mt-1" value={ex.amount} onChange={e=>X({...ex,amount:e.target.value})}/></label><label className="text-sm font-bold">Category<select className="field mt-1" value={ex.category} onChange={e=>X({...ex,category:e.target.value})}>{["Stay","Food","Transport","Activities","Shopping","Other"].map(x=><option key={x}>{x}</option>)}</select></label></div><label className="block text-sm font-bold">Date<input type="date" className="field mt-1" value={ex.date} onChange={e=>X({...ex,date:e.target.value})}/></label><label className="block text-sm font-bold">Paid by<select className="field mt-1" value={ex.paidBy||user.id} onChange={e=>X({...ex,paidBy:e.target.value})}>{trip.members.filter(m=>m.status==="active").map(m=><option key={m.userId} value={m.userId}>{m.name}</option>)}</select></label><label className="block text-sm font-bold">Split type<select className="field mt-1" value={ex.mode} onChange={e=>X({...ex,mode:e.target.value as any})}><option value="equal">Equal split</option><option value="exact">Exact amounts</option></select></label><div className="text-sm font-bold">Participants</div>{visibleMembers.map(m=><div key={m.userId} className="grid grid-cols-2 items-center text-sm"><label><input type="checkbox" className="mr-2" checked={ex.participants.includes(m.userId)} onChange={e=>X({...ex,participants:e.target.checked?[...ex.participants,m.userId]:ex.participants.filter(x=>x!==m.userId)})}/>{m.name}</label>{ex.mode==="exact"&&ex.participants.includes(m.userId)&&<input type="number" min="0" step=".01" placeholder="Exact share" className="field my-1" value={ex.exactShares[m.userId]||""} onChange={e=>X({...ex,exactShares:{...ex.exactShares,[m.userId]:e.target.value}})}/>}</div>)}{isTripAdmin&&<label className="text-sm block"><input type="checkbox" className="mr-2" checked={ex.allowEarlierMembers} onChange={e=>X({...ex,allowEarlierMembers:e.target.checked})}/> Admin override: include members outside their active dates</label>}<label className="text-sm"><input type="checkbox" className="mr-2" checked={ex.fixed} onChange={e=>X({...ex,fixed:e.target.checked})}/> Fixed / upfront cost</label><button className="btn btn-primary w-full" disabled={busy}>Save expense</button></form>})()}
{modal==="stop"&&<form onSubmit={saveStop} className="space-y-3">{[["name","Stop name"],["arrivalAt","Planned arrival"],["departureAt","Planned departure"],["duration","Duration of stay"],["notes","Notes"]].map(([k,l])=><label key={k} className="block text-sm font-bold">{l}<input className="field mt-1" value={(stop as any)[k]} onChange={e=>U({...stop,[k]:e.target.value})}/></label>)}<label className="block text-sm font-bold">Mode from previous stop<select className="field mt-1" value={stop.modeFromPrevious} onChange={e=>U({...stop,modeFromPrevious:e.target.value})}>{["Car / cab","Bus","Train","Flight","Bike / two-wheeler","Walking"].map(x=><option key={x}>{x}</option>)}</select></label><button className="btn btn-primary w-full">Save stop</button></form>}</div></div>}
{note&&<div className="fixed bottom-5 right-5 bg-[#173f32] text-white p-4 rounded-xl shadow-xl text-sm">{note}</div>}</div></main>;
}
