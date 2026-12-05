import React,{useEffect,useRef,useState}from'react';
import{Users,CheckCircle2,ClipboardList,BookOpen,ChevronDown,Star,Send}from'lucide-react';

// ===== Thống kê giảng viên + đánh giá khóa học (v12) =====
const Stars=({value,size=15})=><span className="rv-stars" aria-label={`${value} trên 5 sao`}>{[1,2,3,4,5].map(i=><Star key={i} size={size} className={i<=Math.round(value)?'on':''} fill={i<=Math.round(value)?'currentColor':'none'}/>)}</span>;

function LessonBars({id,api}){
 const[d,setD]=useState(null);const apiRef=useRef(api);apiRef.current=api;
 useEffect(()=>{apiRef.current(`/courses/${id}/analytics`).then(setD).catch(()=>setD({lessons:[],students:0}))},[id]);
 if(!d)return <div className="ins-lessons"><small>Đang tải…</small></div>;
 if(!d.lessons.length)return <div className="ins-lessons"><small>Khóa học chưa có bài học nào.</small></div>;
 return <div className="ins-lessons"><small className="ins-lessons-t">Số học viên đã hoàn thành từng bài học</small>{d.lessons.map((l,i)=>{const p=d.students?Math.round(l.completed/d.students*100):0;return <div className="ins-lrow" key={l._id}><span>{String(i+1).padStart(2,'0')}</span><b title={l.title}>{l.title}</b><div className="bar"><i style={{width:p+'%'}}/></div><em>{l.completed}/{d.students}</em></div>})}</div>}

export function TeacherOverview({api,onOpenCourse,onGoPending}){
 const[d,setD]=useState(null);const[open,setOpen]=useState('');const apiRef=useRef(api);apiRef.current=api;
 useEffect(()=>{let dead=false;apiRef.current('/courses/insights/overview').then(x=>{if(!dead)setD(x)}).catch(()=>{if(!dead)setD({totals:{},courses:[]})});return()=>{dead=true}},[]);
 if(!d)return <section className="panel ins"><div className="ins-skel"><i/><i/><i/><i/></div></section>;
 const t=d.totals||{};
 return <section className="panel ins">
  <div className="panel-head"><div><span className="eyebrow">THỐNG KÊ GIẢNG DẠY</span><h3>Hiệu quả các khóa học của bạn</h3></div></div>
  <div className="ins-kpis">
   <div className="ins-kpi"><span className="ico-tile tone-blue"><BookOpen size={18}/></span><div><b>{t.courses||0}</b><small>Khóa học</small></div></div>
   <div className="ins-kpi"><span className="ico-tile tone-green"><Users size={18}/></span><div><b>{t.enrollments||0}</b><small>Lượt ghi danh</small></div></div>
   <button className={'ins-kpi '+(t.pendingGrading?'is-alert':'')} onClick={onGoPending} disabled={!t.pendingGrading}><span className="ico-tile tone-orange"><ClipboardList size={18}/></span><div><b>{t.pendingGrading||0}</b><small>Bài chờ chấm</small></div></button>
  </div>
  {d.courses.length?<div className="ins-list">{d.courses.map(c=><div className={'ins-row '+(open===c._id?'open':'')} key={c._id}>
   <div className="ins-main"><button className="ins-title" onClick={()=>onOpenCourse?.(c._id)}>{c.title}</button><small>{c.lessons} bài học · {c.students} học viên · {c.completed} hoàn thành{c.ratingCount>0?` · ★ ${c.ratingAvg} (${c.ratingCount})`:''}</small></div>
   <div className="ins-prog"><div className="bar"><i style={{width:c.avgProgress+'%'}}/></div><b>{c.avgProgress}%</b></div>
   {c.pendingGrading>0&&<span className="ins-pend">{c.pendingGrading} chờ chấm</span>}
   <button className="ins-expand" aria-expanded={open===c._id} aria-label="Xem chi tiết từng bài học" onClick={()=>setOpen(open===c._id?'':c._id)}><ChevronDown size={17}/></button>
   {open===c._id&&<LessonBars id={c._id} api={api}/>}
  </div>)}</div>:<p className="ins-none">Bạn chưa có khóa học nào. Hãy tạo khóa học đầu tiên để bắt đầu theo dõi số liệu.</p>}
 </section>}

export function CourseReviews({course,api,toast,canReview,userId}){
 const[d,setD]=useState(null);const[rating,setRating]=useState(0);const[hover,setHover]=useState(0);const[comment,setComment]=useState('');const[busy,setBusy]=useState(false);
 const apiRef=useRef(api);apiRef.current=api;
 const load=()=>apiRef.current(`/courses/${course._id}/reviews`).then(x=>{setD(x);const mine=x.reviews.find(r=>String(r.studentId)===String(userId));if(mine){setRating(mine.rating);setComment(mine.comment||'')}}).catch(()=>setD({ratingAvg:0,ratingCount:0,reviews:[]}));
 useEffect(()=>{load()},[course._id]);
 const submit=async e=>{e.preventDefault();if(!rating){toast('Hãy chọn số sao trước nhé');return}setBusy(true);try{await api(`/courses/${course._id}/reviews`,{method:'POST',body:JSON.stringify({rating,comment})});toast('Cảm ơn bạn đã đánh giá!');load()}catch(err){toast(err.message)}finally{setBusy(false)}};
 if(!d)return null;
 const dist=[5,4,3,2,1].map(n=>[n,d.reviews.filter(r=>r.rating===n).length]);
 const hadMine=d.reviews.some(r=>String(r.studentId)===String(userId));
 return <section className="rv">
  <h3>Đánh giá từ học viên</h3>
  <div className="rv-sum"><div className="rv-score"><b>{d.ratingCount?d.ratingAvg.toFixed(1):'–'}</b><Stars value={d.ratingAvg}/><small>{d.ratingCount} đánh giá</small></div>
   <div className="rv-dist">{dist.map(([n,c])=><div key={n}><span>{n}★</span><div className="bar"><i style={{width:(d.reviews.length?c/d.reviews.length*100:0)+'%'}}/></div><em>{c}</em></div>)}</div></div>
  {canReview&&<form className="rv-form" onSubmit={submit}><b>{hadMine?'Cập nhật đánh giá của bạn':'Bạn thấy khóa học này thế nào?'}</b>
   <div className="rv-pick" role="radiogroup" aria-label="Chọn số sao" onMouseLeave={()=>setHover(0)}>{[1,2,3,4,5].map(i=><button type="button" key={i} role="radio" aria-checked={rating===i} aria-label={`${i} sao`} onMouseEnter={()=>setHover(i)} onClick={()=>setRating(i)} className={i<=(hover||rating)?'on':''}><Star size={24} fill={i<=(hover||rating)?'currentColor':'none'}/></button>)}</div>
   <textarea rows={2} maxLength={600} value={comment} onChange={e=>setComment(e.target.value)} placeholder="Chia sẻ cảm nhận của bạn (không bắt buộc)…"/>
   <button className="primary" disabled={busy||!rating}><Send size={14}/> {busy?'Đang gửi…':hadMine?'Cập nhật':'Gửi đánh giá'}</button></form>}
  {d.reviews.length>0?<div className="rv-list">{d.reviews.slice(0,8).map(r=><div className="rv-item" key={r._id}><span className="msg-av" style={{width:36,height:36,fontSize:14}}>{(r.name||'?').trim().split(/\s+/).slice(-1)[0][0].toUpperCase()}</span><div><div className="rv-who"><b>{r.name}</b><Stars value={r.rating} size={12}/><small>{new Date(r.at).toLocaleDateString('vi-VN')}</small></div>{r.comment&&<p>{r.comment}</p>}</div></div>)}</div>:<p className="ins-none">Chưa có đánh giá nào. {canReview?'Hãy là người đầu tiên!':'Học viên đã ghi danh có thể đánh giá sau khi học.'}</p>}
 </section>}
