import React,{useEffect,useMemo,useRef,useState}from'react';
import{FileText,Clock,CheckCircle2,Hourglass,Send,Search,ChevronDown,Link2,Trophy,CalendarClock,ClipboardList,Users,Download,AlertCircle,Sparkles,X}from'lucide-react';

// ============================================================
//  BÀI TẬP — giao diện mới cho sinh viên và giảng viên
// ============================================================
const DAY=864e5;
const fmtDate=d=>d?new Date(d).toLocaleDateString('vi-VN'):'Chưa đặt hạn';
const fmtDateTime=d=>d?new Date(d).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'}):'';
const norm=s=>(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
const isUrl=s=>/^https?:\/\/\S+$/i.test(s);
const pct=(v,m)=>m?Math.max(0,Math.min(100,Math.round(v/m*100))):0;
const rank=p=>p>=90?'Xuất sắc':p>=80?'Giỏi':p>=65?'Khá':p>=50?'Trung bình':'Cần cố gắng hơn';

// Hạn nộp: trả về nhãn + mức độ khẩn cấp. Khớp với quy tắc khóa bài của máy chủ (quá hạn hơn 1 ngày).
export function dueInfo(a){
 if(!a?.dueDate)return{tone:'none',label:'Không đặt hạn',overdue:false,days:null};
 const end=new Date(a.dueDate).getTime()+DAY,rem=end-Date.now();
 if(rem<0){const n=Math.ceil(-rem/DAY);return{tone:'late',label:`Quá hạn ${n} ngày`,overdue:true,days:-n}}
 const days=Math.ceil(rem/DAY)-1;
 if(days<=0)return{tone:'hot',label:'Hạn chót hôm nay',overdue:false,days:0};
 if(days===1)return{tone:'hot',label:'Hạn chót ngày mai',overdue:false,days};
 if(days<=3)return{tone:'warm',label:`Còn ${days} ngày`,overdue:false,days};
 return{tone:'cool',label:`Còn ${days} ngày`,overdue:false,days}}

function Empty({icon:I=ClipboardList,title,text}){return <div className="as-empty"><span><I size={26}/></span>{title&&<b>{title}</b>}<p>{text}</p></div>}
function DueChip({info}){return <span className={'as-due due-'+info.tone}><CalendarClock size={13}/>{info.label}</span>}
function Ring({value,max}){const p=pct(value,max);return <span className="as-ring" style={{'--p':p}}><b>{value}</b><small>/{max}</small></span>}
function Stat({icon:I,tone,label,value,hint}){return <div className="as-stat"><span className={'ico-tile tone-'+tone}><I size={18}/></span><div><small>{label}</small><b>{value}</b>{hint&&<em>{hint}</em>}</div></div>}
function Tabs({tabs,value,onChange}){return <div className="as-tabs" role="tablist">{tabs.map(t=><button key={t.id} role="tab" aria-selected={value===t.id} className={value===t.id?'on':''} onClick={()=>onChange(t.id)}>{t.label}<em>{t.count}</em></button>)}</div>}

// ---------- trạng thái của một bài tập đối với sinh viên ----------
function statusOf(a){const s=a.submission,d=dueInfo(a);
 if(s&&s.score!=null)return'graded';if(s)return'submitted';if(d.overdue)return'missed';return'todo'}
const STATUS={
 todo:{label:'Cần làm',icon:ClipboardList},
 submitted:{label:'Đã nộp · chờ chấm',icon:Hourglass},
 graded:{label:'Đã chấm điểm',icon:CheckCircle2},
 missed:{label:'Quá hạn',icon:AlertCircle}};

// ============================================================
//  SINH VIÊN
// ============================================================
function AssignCard({a,api,toast,onDone,open,onToggle}){
 const sub=a.submission,st=statusOf(a),due=dueInfo(a),max=a.maxScore||10,graded=st==='graded',locked=graded||st==='missed';
 const draftKey='learnify_draft_'+a._id;
 const[text,setText]=useState(()=>{if(sub?.text)return sub.text;try{return JSON.parse(localStorage.getItem(draftKey)||'{}').text||''}catch{return''}});
 const[link,setLink]=useState(()=>{if(sub?.fileUrl)return sub.fileUrl;try{return JSON.parse(localStorage.getItem(draftKey)||'{}').link||''}catch{return''}});
 const[busy,setBusy]=useState(false);const[err,setErr]=useState('');const[draftSaved,setDraftSaved]=useState(false);
 const dirty=text!==(sub?.text||'')||link!==(sub?.fileUrl||'');
 // Tự lưu nháp để lỡ tải lại trang cũng không mất bài đang viết
 useEffect(()=>{if(locked||!dirty)return;const t=setTimeout(()=>{try{localStorage.setItem(draftKey,JSON.stringify({text,link}));setDraftSaved(true);setTimeout(()=>setDraftSaved(false),1400)}catch{}},600);return()=>clearTimeout(t)},[text,link]);
 const submit=async()=>{setErr('');const t=text.trim(),l=link.trim();
  if(!t&&!l){setErr('Hãy nhập nội dung bài làm hoặc dán liên kết bài làm của bạn.');return}
  if(l&&!isUrl(l)){setErr('Liên kết cần bắt đầu bằng http:// hoặc https://');return}
  setBusy(true);try{await api(`/learning/assignments/${a._id}/submit`,{method:'POST',body:JSON.stringify({text:t,fileUrl:l})});try{localStorage.removeItem(draftKey)}catch{}toast(sub?'Đã cập nhật bài nộp':'Nộp bài thành công, giỏi lắm! 🎉');await onDone?.()}catch(e){setErr(e.message)}finally{setBusy(false)}};
 const S=STATUS[st];const SI=S.icon;
 return <article className={`as-card s-${st} ${open?'open':''}`}>
  <button className="as-head" onClick={onToggle} aria-expanded={open}>
   <span className={'as-ico s-'+st}><SI size={19}/></span>
   <span className="as-main"><b>{a.title}</b><small>{a.course?.title||'Khóa học'} · Tối đa {max} điểm</small></span>
   {st==='graded'?<Ring value={sub.score} max={max}/>:<>{!sub&&<DueChip info={due}/>}<span className={'as-state s-'+st}>{S.label}</span></>}
   <ChevronDown className="as-chev" size={18}/>
  </button>
  {open&&<div className="as-body">
   {a.description&&<p className="as-desc">{a.description}</p>}
   <div className="as-meta"><span><CalendarClock size={14}/>Hạn nộp: <b>{fmtDate(a.dueDate)}</b></span>{sub&&<span><Clock size={14}/>Nộp lúc: <b>{fmtDateTime(sub.submittedAt||sub.updatedAt)}</b></span>}</div>
   {graded&&<div className="as-result"><Ring value={sub.score} max={max}/><div><b>{rank(pct(sub.score,max))} · {pct(sub.score,max)}%</b><small>Bài đã được chấm nên không thể chỉnh sửa.</small>{sub.feedback&&<blockquote>{sub.feedback}</blockquote>}</div></div>}
   {st==='missed'&&<div className="as-note warn"><AlertCircle size={16}/>Bài tập đã quá hạn hơn một ngày nên không thể nộp nữa. Nếu cần mở lại, hãy nhắn giảng viên của khóa học.</div>}
   {!locked&&<div className="as-form">
    <label>Nội dung bài làm<textarea value={text} maxLength={5000} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();submit()}}} placeholder="Viết câu trả lời, ghi chú hoặc mô tả cách bạn giải bài…"/></label>
    <label>Liên kết bài làm <i>(không bắt buộc)</i><span className="as-linkbox"><Link2 size={15}/><input value={link} onChange={e=>setLink(e.target.value)} placeholder="https://drive.google.com/… hoặc https://github.com/…"/></span></label>
    {err&&<div className="as-note error"><AlertCircle size={15}/>{err}</div>}
    <div className="as-form-foot"><small>{text.length}/5000 ký tự{draftSaved?' · Đã lưu nháp':''}{!draftSaved&&' · Ctrl + Enter để nộp'}</small><button className="primary" onClick={submit} disabled={busy||(!dirty&&!!sub)}>{busy?'Đang nộp…':sub?'Cập nhật bài nộp':'Nộp bài tập'}<Send size={14}/></button></div>
   </div>}
   {graded&&sub.text&&<div className="as-mine"><small>Bài bạn đã nộp</small><p>{sub.text}</p>{sub.fileUrl&&<a href={sub.fileUrl} target="_blank" rel="noreferrer noopener">Mở liên kết bài làm</a>}</div>}
  </div>}
 </article>}

export function StudentAssignments({assignments,api,toast,onDone,onGoCourses}){
 const[tab,setTab]=useState('all');const[q,setQ]=useState('');const[sort,setSort]=useState('due');const[openId,setOpenId]=useState(null);const first=useRef(true);
 const list=(assignments||[]).map(a=>({...a,_st:statusOf(a)}));
 const count=k=>list.filter(a=>a._st===k).length;
 const next=useMemo(()=>list.filter(a=>a._st==='todo').sort((x,y)=>(x.dueDate?new Date(x.dueDate):1e15)-(y.dueDate?new Date(y.dueDate):1e15))[0],[assignments]);
 // Lần đầu vào trang: mở sẵn bài gần hạn nhất để làm ngay
 useEffect(()=>{if(first.current&&next){first.current=false;setOpenId(next._id)}},[next?._id]);
 const gradedList=list.filter(a=>a._st==='graded');
 const avgPct=gradedList.length?Math.round(gradedList.reduce((s,a)=>s+pct(a.submission.score,a.maxScore||10),0)/gradedList.length):null;
 const shown=list.filter(a=>(tab==='all'||a._st===tab)&&(!q.trim()||norm(a.title+' '+(a.course?.title||'')+' '+(a.description||'')).includes(norm(q.trim()))))
  .sort((x,y)=>sort==='new'?new Date(y.createdAt||0)-new Date(x.createdAt||0):sort==='course'?(x.course?.title||'').localeCompare(y.course?.title||'','vi')||0:(x.dueDate?new Date(x.dueDate):1e15)-(y.dueDate?new Date(y.dueDate):1e15));
 if(!list.length)return <div className="as"><Empty title="Chưa có bài tập nào" text="Hãy ghi danh một khóa học, bài tập của giảng viên sẽ xuất hiện tại đây."/>{onGoCourses&&<button className="primary as-cta" onClick={onGoCourses}>Khám phá khóa học</button>}</div>;
 const nextDue=next&&dueInfo(next);
 return <div className="as">
  <div className="as-stats">
   <Stat icon={ClipboardList} tone="blue" label="Tổng số bài tập" value={list.length}/>
   <Stat icon={Clock} tone="orange" label="Cần làm" value={count('todo')} hint={count('missed')?`${count('missed')} bài đã quá hạn`:'Chưa có bài quá hạn'}/>
   <Stat icon={Hourglass} tone="purple" label="Chờ chấm" value={count('submitted')}/>
   <Stat icon={Trophy} tone="green" label="Điểm trung bình" value={avgPct==null?'—':avgPct+'%'} hint={avgPct==null?'Chưa có bài được chấm':rank(avgPct)}/>
  </div>
  {next&&<button className={'as-next due-'+nextDue.tone} onClick={()=>{setTab('all');setOpenId(next._id)}}><span className="as-next-ico"><Sparkles size={18}/></span><span><small>BÀI CẦN LÀM TIẾP THEO</small><b>{next.title}</b><em>{next.course?.title} · {nextDue.label}</em></span><span className="as-next-go">Làm ngay →</span></button>}
  <div className="as-toolbar">
   <Tabs value={tab} onChange={setTab} tabs={[{id:'all',label:'Tất cả',count:list.length},{id:'todo',label:'Cần làm',count:count('todo')},{id:'submitted',label:'Chờ chấm',count:count('submitted')},{id:'graded',label:'Đã chấm',count:count('graded')},{id:'missed',label:'Quá hạn',count:count('missed')}]}/>
   <div className="as-tools"><label className="as-search"><Search size={15}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Tìm bài tập…" aria-label="Tìm bài tập"/>{q&&<button onClick={()=>setQ('')} aria-label="Xóa"><X size={13}/></button>}</label>
   <select value={sort} onChange={e=>setSort(e.target.value)} aria-label="Sắp xếp"><option value="due">Hạn nộp gần nhất</option><option value="new">Mới giao</option><option value="course">Theo khóa học</option></select></div>
  </div>
  <div className="as-list">{shown.length?shown.map(a=><AssignCard key={a._id} a={a} api={api} toast={toast} onDone={onDone} open={openId===a._id} onToggle={()=>setOpenId(openId===a._id?null:a._id)}/>):<Empty icon={Search} title="Không có bài tập phù hợp" text="Thử đổi bộ lọc hoặc từ khóa tìm kiếm nhé."/>}</div>
 </div>}

// ============================================================
//  GIẢNG VIÊN
// ============================================================
const QUICK_FB=['Làm rất tốt, tiếp tục phát huy nhé!','Bài đạt yêu cầu, cần trình bày rõ ràng hơn.','Còn thiếu một vài ý, em bổ sung thêm nhé.','Chưa đạt yêu cầu, em hãy làm lại giúp thầy/cô.'];
function GradeRow({s,max,api,toast,onSaved}){
 const[score,setScore]=useState(s.score??'');const[fb,setFb]=useState(s.feedback||'');const[busy,setBusy]=useState(false);const graded=s.score!=null;
 const save=async()=>{const n=Number(score);if(score===''||isNaN(n))return toast('Vui lòng nhập điểm');if(n<0||n>max)return toast(`Điểm phải từ 0 đến ${max}`);setBusy(true);try{const r=await api(`/learning/submissions/${s._id}/grade`,{method:'PATCH',body:JSON.stringify({score:n,feedback:fb})});onSaved(r);toast('Đã lưu điểm')}catch(e){toast(e.message)}finally{setBusy(false)}};
 return <div className={'tg-row '+(graded?'graded':'')}>
  <div className="tg-who"><span className="tg-av">{(s.student?.name||'?').trim().split(' ').slice(-1)[0][0]}</span><div><b>{s.student?.name||'Sinh viên'}</b><small>{s.student?.email} · Nộp lúc {fmtDateTime(s.submittedAt||s.updatedAt)}</small></div><span className={'as-state '+(graded?'s-graded':'s-submitted')}>{graded?`${s.score}/${max} điểm`:'Chờ chấm'}</span></div>
  {s.text&&<p className="tg-text">{s.text}</p>}
  {s.fileUrl&&<a className="tg-link" href={s.fileUrl} target="_blank" rel="noreferrer noopener"><Link2 size={14}/>Mở liên kết bài làm</a>}
  <div className="tg-grade"><div className="tg-score"><input type="number" min="0" max={max} step="0.25" value={score} onChange={e=>setScore(e.target.value)} placeholder="Điểm" aria-label="Điểm"/><span>/ {max}</span></div>
   <div className="tg-quick">{[1,.8,.5].map(f=><button key={f} type="button" onClick={()=>setScore(String(Math.round(max*f*100)/100))}>{Math.round(f*100)}%</button>)}</div></div>
  <input className="tg-fb" value={fb} onChange={e=>setFb(e.target.value)} placeholder="Nhận xét cho sinh viên…"/>
  <div className="tg-foot"><div className="tg-chips">{QUICK_FB.map(t=><button key={t} type="button" onClick={()=>setFb(t)}>{t.length>26?t.slice(0,24)+'…':t}</button>)}</div><button className="primary" onClick={save} disabled={busy}>{busy?'Đang lưu…':graded?'Cập nhật điểm':'Lưu điểm'}</button></div>
 </div>}

function exportCsv(a,roster,subs){
 const max=a.maxScore||10;const rows=[['Họ và tên','Email','Trạng thái','Điểm','Điểm tối đa','Nộp lúc','Nhận xét']];
 const by=new Map(subs.map(s=>[String(s.student?._id),s]));
 roster.forEach(e=>{const s=by.get(String(e.student?._id));rows.push([e.student?.name||'',e.student?.email||'',s?(s.score!=null?'Đã chấm':'Chờ chấm'):'Chưa nộp',s?.score??'',max,s?fmtDateTime(s.submittedAt||s.updatedAt):'',s?.feedback||''])});
 const csv='﻿'+rows.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(',')).join('\r\n');
 const u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const l=document.createElement('a');l.href=u;l.download=`diem-${norm(a.title).replace(/[^a-z0-9]+/g,'-').slice(0,40)||'bai-tap'}.csv`;l.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}

function TeacherItem({a,roster,subs,loading,api,toast,onSaved,open,onToggle}){
 const[f,setF]=useState('all');const max=a.maxScore||10,due=dueInfo(a);
 const total=roster.length,sent=subs.length,graded=subs.filter(s=>s.score!=null).length,waiting=sent-graded;
 const avg=graded?Math.round(subs.filter(s=>s.score!=null).reduce((t,s)=>t+s.score,0)/graded*100)/100:null;
 const missing=roster.filter(e=>!subs.some(s=>String(s.student?._id)===String(e.student?._id)));
 const view=subs.filter(s=>f==='all'||(f==='wait'?s.score==null:s.score!=null));
 const rate=total?Math.round(sent/total*100):0;
 return <article className={'as-card ta '+(open?'open':'')}>
  <button className="as-head" onClick={onToggle} aria-expanded={open}>
   <span className="as-ico s-todo"><FileText size={19}/></span>
   <span className="as-main"><b>{a.title}</b><small>Hạn: {fmtDate(a.dueDate)} · Tối đa {max} điểm</small></span>
   <span className="ta-prog"><span className="ta-bar"><i style={{width:rate+'%'}}/></span><small>{loading?'…':`${sent}/${total} đã nộp`}</small></span>
   {waiting>0&&<span className="as-state s-submitted">{waiting} chờ chấm</span>}
   <DueChip info={due}/><ChevronDown className="as-chev" size={18}/>
  </button>
  {open&&<div className="as-body">
   {a.description&&<p className="as-desc">{a.description}</p>}
   <div className="ta-kpis"><div><b>{total}</b><small>Sinh viên</small></div><div><b>{sent}</b><small>Đã nộp</small></div><div><b>{waiting}</b><small>Chờ chấm</small></div><div><b>{avg==null?'—':avg}</b><small>Điểm TB</small></div>
    <button className="secondary" onClick={()=>exportCsv(a,roster,subs)} disabled={!total}><Download size={15}/>Xuất bảng điểm</button></div>
   {loading?<p className="ta-hint">Đang tải bài nộp…</p>:<>
    <Tabs value={f} onChange={setF} tabs={[{id:'all',label:'Tất cả',count:sent},{id:'wait',label:'Chờ chấm',count:waiting},{id:'done',label:'Đã chấm',count:graded}]}/>
    <div className="tg-list">{view.length?view.map(s=><GradeRow key={s._id} s={s} max={max} api={api} toast={toast} onSaved={onSaved}/>):<Empty icon={Users} text={sent?'Không có bài nào trong mục này.':'Chưa có sinh viên nào nộp bài.'}/>}</div>
    {missing.length>0&&<div className="tg-missing"><small>CHƯA NỘP ({missing.length})</small><div>{missing.map(e=><span key={e._id}>{e.student?.name||e.student?.email}</span>)}</div></div>}</>}
  </div>}
 </article>}

export function TeacherAssignments({courses,api,toast,onGoCourses}){
 const[data,setData]=useState({});const[rosters,setRosters]=useState({});const[subs,setSubs]=useState({});const[loading,setLoading]=useState(true);const[open,setOpen]=useState('');
 useEffect(()=>{let live=true;(async()=>{try{
  const[as,ros]=await Promise.all([Promise.all(courses.map(c=>api('/learning/assignments/course/'+c._id))),Promise.all(courses.map(c=>api(`/courses/${c._id}/roster`).catch(()=>[])))]);
  const flat=as.flat();const ss=await Promise.all(flat.map(a=>api(`/learning/assignments/${a._id}/submissions`).catch(()=>[])));
  if(!live)return;const m={},r={},sm={};courses.forEach((c,i)=>{m[c._id]=as[i];r[c._id]=ros[i]});flat.forEach((a,i)=>sm[a._id]=ss[i]);setData(m);setRosters(r);setSubs(sm)}catch(e){toast(e.message)}finally{if(live)setLoading(false)}})();return()=>{live=false}},[courses.length]);
 const saved=s=>setSubs(all=>{const n={...all};for(const k in n)n[k]=n[k].map(x=>x._id===s._id?{...x,score:s.score,feedback:s.feedback}:x);return n});
 if(!courses.length)return <div className="as"><Empty title="Bạn chưa có khóa học nào" text="Hãy tạo khóa học, sau đó giao bài tập trong trang chi tiết khóa học."/>{onGoCourses&&<button className="primary as-cta" onClick={onGoCourses}>Đến quản lý khóa học</button>}</div>;
 const all=Object.values(data).flat();const allSubs=Object.values(subs).flat();
 const waiting=allSubs.filter(s=>s.score==null).length;const gradedAll=allSubs.filter(s=>s.score!=null);
 return <div className="as">
  <div className="as-stats">
   <Stat icon={ClipboardList} tone="blue" label="Bài tập đã giao" value={loading?'…':all.length}/>
   <Stat icon={Send} tone="purple" label="Bài đã nộp" value={loading?'…':allSubs.length}/>
   <Stat icon={Hourglass} tone="orange" label="Cần chấm" value={loading?'…':waiting} hint={waiting?'Sinh viên đang chờ điểm':'Bạn đã chấm hết rồi'}/>
   <Stat icon={CheckCircle2} tone="green" label="Đã chấm" value={loading?'…':gradedAll.length}/>
  </div>
  {courses.map(c=>{const list=data[c._id]||[];return <section key={c._id} className="ta-course2"><div className="ta-chead"><h4>{c.title}</h4><span>{list.length} bài tập · {(rosters[c._id]||[]).length} sinh viên</span></div>
   {list.length?list.map(a=><TeacherItem key={a._id} a={a} roster={rosters[c._id]||[]} subs={subs[a._id]||[]} loading={loading} api={api} toast={toast} onSaved={saved} open={open===a._id} onToggle={()=>setOpen(open===a._id?'':a._id)}/>):<p className="ta-hint">Khóa học này chưa có bài tập. Vào chi tiết khóa học → "Tạo bài tập" để giao bài.</p>}</section>})}
 </div>}
