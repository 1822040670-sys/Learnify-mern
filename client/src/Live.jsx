import React,{useEffect,useMemo,useState}from'react';
import{Radio,Video,Plus,Clock,CalendarDays,Trash2,Copy,ExternalLink,X,Hourglass,CheckCircle2}from'lucide-react';

// ===== Lớp học trực tuyến (v12) =====
// Giảng viên lên lịch buổi học; sinh viên đã ghi danh thấy lịch và vào phòng khi đến giờ.
export const sessionStatus=(s,nowMs=Date.now())=>{const st=new Date(s.startsAt).getTime(),en=st+(s.durationMin||60)*60000;return nowMs<st?(st-nowMs<=15*60000?'soon':'upcoming'):nowMs<=en?'live':'ended'};
const p2=n=>String(n).padStart(2,'0');
const hm=d=>`${p2(d.getHours())}:${p2(d.getMinutes())}`;
function until(ms){if(ms<=0)return'ngay bây giờ';const m=Math.ceil(ms/60000);if(m<60)return`${m} phút nữa`;const h=Math.floor(m/60);if(h<24)return`${h} giờ${m%60?` ${m%60} phút`:''} nữa`;const d=Math.floor(h/24);return`${d} ngày${h%24?` ${h%24} giờ`:''} nữa`}
const STATUS={live:['Đang diễn ra','live'],soon:['Sắp bắt đầu','soon'],upcoming:['Sắp diễn ra','up'],ended:['Đã kết thúc','end']};
const toLocalInput=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`;

function SessionCard({s,now,canManage,onDelete,toast}){
 const st=sessionStatus(s,now),start=new Date(s.startsAt),end=new Date(start.getTime()+s.durationMin*60000);
 const joinable=st==='live'||st==='soon'||canManage&&st!=='ended';
 const copy=async()=>{try{await navigator.clipboard.writeText(s.joinUrl);toast('Đã sao chép link phòng học')}catch{toast('Không thể sao chép link')}};
 return <article className={'live-card st-'+STATUS[st][1]}>
  <div className="live-date"><b>{p2(start.getDate())}</b><small>Th{start.getMonth()+1}</small></div>
  <div className="live-body">
   <div className="live-top"><span className={'live-chip '+STATUS[st][1]}>{st==='live'&&<i/>}{STATUS[st][0]}</span><span className="live-course">{s.course?.title||'Khóa học'}</span></div>
   <h4>{s.title}</h4>
   {s.description&&<p>{s.description}</p>}
   <div className="live-meta"><span><Clock size={13}/> {hm(start)} – {hm(end)}</span><span><Hourglass size={13}/> {s.durationMin} phút</span>{st==='upcoming'||st==='soon'?<span className="live-in">Bắt đầu {until(start.getTime()-now)}</span>:st==='live'?<span className="live-in">Kết thúc {until(end.getTime()-now)}</span>:null}</div>
  </div>
  <div className="live-actions">
   {st!=='ended'&&(joinable?<a className="primary" href={s.joinUrl} target="_blank" rel="noopener noreferrer"><Video size={15}/> Vào lớp</a>:<button className="secondary" disabled title="Phòng học mở trước giờ bắt đầu 15 phút"><Video size={15}/> Chưa đến giờ</button>)}
   {st!=='ended'&&<button className="live-ico" onClick={copy} title="Sao chép link" aria-label="Sao chép link"><Copy size={15}/></button>}
   {canManage&&<button className="live-ico danger" onClick={()=>onDelete(s)} title="Hủy buổi học" aria-label="Hủy buổi học"><Trash2 size={15}/></button>}
  </div>
 </article>}

function CreateModal({courses,api,toast,onClose,onCreated}){
 const first=new Date(Date.now()+864e5);first.setHours(19,0,0,0);
 const[f,setF]=useState({course:courses[0]?._id||'',title:'',description:'',startsAt:toLocalInput(first),durationMin:60,meetUrl:''});const[busy,setBusy]=useState(false);
 useEffect(()=>{const k=e=>{if(e.key==='Escape')onClose()};document.addEventListener('keydown',k);return()=>document.removeEventListener('keydown',k)},[]);
 const set=k=>e=>setF({...f,[k]:e.target.value});
 const submit=async e=>{e.preventDefault();if(busy)return;setBusy(true);
  try{const body={...f,startsAt:new Date(f.startsAt).toISOString(),durationMin:Number(f.durationMin)};if(!body.meetUrl.trim())delete body.meetUrl;
   await api('/live',{method:'POST',body:JSON.stringify(body)});toast('Đã lên lịch buổi học');onCreated()}
  catch(err){toast(err.message)}finally{setBusy(false)}};
 return <div className="modal-backdrop" onClick={onClose}><div className="modal" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={onClose} aria-label="Đóng"><X/></button>
  <span className="eyebrow">BUỔI HỌC TRỰC TUYẾN</span><h2>Lên lịch buổi học</h2>
  {!courses.length?<p>Bạn cần có ít nhất một khóa học để lên lịch buổi học trực tuyến.</p>:
  <form onSubmit={submit}>
   <label>Khóa học<select required value={f.course} onChange={set('course')}>{courses.map(c=><option key={c._id} value={c._id}>{c.title}</option>)}</select></label>
   <label>Tên buổi học<input required maxLength={200} value={f.title} onChange={set('title')} placeholder="Ví dụ: Hỏi đáp tuần 3"/></label>
   <label>Mô tả (không bắt buộc)<input maxLength={1000} value={f.description} onChange={set('description')} placeholder="Nội dung chính, cần chuẩn bị gì…"/></label>
   <label>Bắt đầu lúc<input type="datetime-local" required value={f.startsAt} onChange={set('startsAt')}/></label>
   <label>Thời lượng<select value={f.durationMin} onChange={set('durationMin')}>{[30,45,60,90,120,180].map(m=><option key={m} value={m}>{m} phút</option>)}</select></label>
   <label>Link phòng học riêng (không bắt buộc)<input type="url" value={f.meetUrl} onChange={set('meetUrl')} placeholder="Để trống để dùng phòng Jitsi Meet tự động"/></label>
   <p className="lesson-hint">Để trống, Learnify tạo sẵn một phòng Jitsi Meet miễn phí (không cần tài khoản). Bạn cũng có thể dán link Google Meet hoặc Zoom.</p>
   <button className="primary full" disabled={busy}>{busy?'Đang lưu…':'Lên lịch'}</button>
  </form>}
 </div></div>}

export default function LivePage({sessions,reload,api,toast,user,courses,isStudent,now}){
 const[modal,setModal]=useState(false);const[tab,setTab]=useState('up');const nowMs=now?.getTime?.()??Date.now();
 const[tick,setTick]=useState(Date.now());
 useEffect(()=>{reload?.();const t=setInterval(()=>setTick(Date.now()),30000);return()=>clearInterval(t)},[]);
 const t=Math.max(tick,nowMs);
 const{upcoming,ended,live,next}=useMemo(()=>{
  const list=[...(sessions||[])];const up=list.filter(s=>sessionStatus(s,t)!=='ended').sort((a,b)=>new Date(a.startsAt)-new Date(b.startsAt));
  const en=list.filter(s=>sessionStatus(s,t)==='ended').sort((a,b)=>new Date(b.startsAt)-new Date(a.startsAt));
  return{upcoming:up,ended:en,live:up.filter(s=>sessionStatus(s,t)==='live'),next:up[0]};
 },[sessions,t]);
 const canManageAll=!isStudent;
 const del=async s=>{if(!window.confirm(`HỦY BUỔI HỌC\n\nBạn có chắc muốn hủy "${s.title}"?`))return;try{await api('/live/'+s._id,{method:'DELETE'});toast('Đã hủy buổi học');reload?.()}catch(e){toast(e.message)}};
 const shown=tab==='up'?upcoming:ended;
 const nst=next&&sessionStatus(next,t);

 return <div className="live">
  <section className={'live-hero '+(nst==='live'?'is-live':'')}>
   <div className="live-hero-glow"/>
   <div className="live-hero-copy">
    <span className="live-hero-tag"><Radio size={13}/> {nst==='live'?'ĐANG DIỄN RA':'BUỔI HỌC TIẾP THEO'}</span>
    {next?<><h2>{next.title}</h2><p>{next.course?.title} · {new Date(next.startsAt).toLocaleString('vi-VN',{weekday:'long',day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'})} · {nst==='live'?'đang học':`bắt đầu ${until(new Date(next.startsAt).getTime()-t)}`}</p>
     <div className="live-hero-actions">{(nst==='live'||nst==='soon'||canManageAll)?<a className="live-join" href={next.joinUrl} target="_blank" rel="noopener noreferrer"><Video size={17}/> Vào lớp ngay <ExternalLink size={14}/></a>:<span className="live-wait"><Clock size={15}/> Phòng học mở trước giờ bắt đầu 15 phút</span>}</div></>
    :<><h2>{isStudent?'Chưa có buổi học nào được lên lịch':'Bạn chưa lên lịch buổi học nào'}</h2><p>{isStudent?'Khi giảng viên của các khóa học bạn ghi danh lên lịch học trực tuyến, buổi học sẽ xuất hiện tại đây và trong Lịch học.':'Tạo buổi học trực tuyến để gặp gỡ học viên, giải đáp thắc mắc và giảng bài trực tiếp.'}</p></>}
   </div>
   {!isStudent&&<button className="live-create" onClick={()=>setModal(true)}><Plus size={17}/> Lên lịch buổi học</button>}
  </section>

  <div className="live-sum"><div><b>{upcoming.length}</b><small>Sắp diễn ra</small></div><div><b>{live.length}</b><small>Đang diễn ra</small></div><div><b>{ended.length}</b><small>Đã kết thúc (14 ngày)</small></div></div>

  <div className="as-tabs live-tabs" role="tablist">{[['up',`Sắp diễn ra (${upcoming.length})`],['end',`Đã kết thúc (${ended.length})`]].map(([id,l])=><button key={id} role="tab" aria-selected={tab===id} className={tab===id?'on':''} onClick={()=>setTab(id)}>{l}</button>)}</div>

  <div className="live-list">
   {shown.length?shown.map(s=><SessionCard key={s._id} s={s} now={t} toast={toast} canManage={canManageAll} onDelete={del}/>)
   :<div className="as-empty"><span>{tab==='up'?<CalendarDays size={26}/>:<CheckCircle2 size={26}/>}</span><b>{tab==='up'?'Không có buổi học sắp tới':'Chưa có buổi học nào kết thúc'}</b><p>{tab==='up'?(isStudent?'Hãy ghi danh thêm khóa học để không bỏ lỡ buổi học trực tuyến nào.':'Bấm "Lên lịch buổi học" để tạo buổi học đầu tiên.'):'Các buổi học đã kết thúc trong 14 ngày qua sẽ hiển thị ở đây.'}</p></div>}
  </div>
  <p className="live-foot"><Video size={14}/> Phòng học mặc định dùng Jitsi Meet, mở trong tab mới. Hãy bật micro/camera khi trình duyệt hỏi quyền.</p>
  {modal&&<CreateModal courses={courses} api={api} toast={toast} onClose={()=>setModal(false)} onCreated={()=>{setModal(false);reload?.()}}/>}
 </div>}
