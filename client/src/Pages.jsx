import React,{useState}from'react';
import{Award,CheckCircle2,XCircle,ShieldCheck,Play,Radio,MessageCircle,Sparkles,BookOpen,Printer,Video,CalendarDays,Users,Bell,Search}from'lucide-react';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const doneOf=e=>e.progress>=100;

// ---------- Chứng chỉ: cấp từ máy chủ, có mã xác thực công khai ----------
// Cửa sổ in được mở NGAY khi bấm (trước khi gọi API) để trình duyệt không chặn popup.
function openCertWindow(){const w=window.open('','_blank');if(w)w.document.write('<!doctype html><meta charset="utf-8"><title>Đang tạo chứng chỉ…</title><body style="font-family:sans-serif;display:grid;place-items:center;height:100vh;color:#5f6b80">Đang tạo chứng chỉ…</body>');return w}
function writeCertificate(w,cert){
 const date=new Date(cert.issuedAt).toLocaleDateString('vi-VN',{day:'numeric',month:'long',year:'numeric'});
 w.document.open();
 w.document.write(`<!doctype html><html lang="vi"><meta charset="utf-8"><title>Chứng chỉ - ${esc(cert.courseTitle)}</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&display=swap"><style>
 @page{size:A4 landscape;margin:0}*{box-sizing:border-box}body{margin:0;font-family:'Be Vietnam Pro',Arial,sans-serif;background:#eef2fb;display:grid;place-items:center;min-height:100vh}
 .c{width:1050px;height:740px;background:#fff;position:relative;padding:60px 80px;text-align:center;border:14px solid #2458d8;outline:3px solid #8cf2d0;outline-offset:-26px;display:flex;flex-direction:column;justify-content:center;gap:10px}
 .k{letter-spacing:6px;font-size:14px;font-weight:700;color:#2458d8}h1{font-family:'Bricolage Grotesque','Be Vietnam Pro',Arial,sans-serif;font-size:54px;margin:6px 0;color:#172033;letter-spacing:-1px}
 .n{font-size:44px;font-weight:800;color:#2458d8;margin:12px 0;border-bottom:2px solid #dfe6f5;display:inline-block;align-self:center;padding:0 40px 8px}
 p{margin:0;font-size:17px;color:#5f6b80}.t{font-size:28px;font-weight:700;color:#172033;margin:8px 0}
 .f{display:flex;justify-content:space-between;margin-top:40px;font-size:14px;color:#5f6b80}b{color:#172033}
 .v{position:absolute;left:0;right:0;bottom:44px;font-size:12px;color:#8793a8;letter-spacing:.5px}.v b{font-family:ui-monospace,Menlo,monospace;letter-spacing:1.5px;color:#2458d8}
 @media print{body{background:#fff}}</style><body><div class="c"><div class="k">LEARNIFY</div><h1>CHỨNG CHỈ HOÀN THÀNH</h1><p>Chứng nhận rằng</p><div class="n">${esc(cert.studentName)}</div><p>đã hoàn thành xuất sắc 100% khóa học</p><div class="t">${esc(cert.courseTitle)}</div>
 <div class="f"><span>Giảng viên: <b>${esc(cert.teacherName)}</b></span><span>Ngày cấp: <b>${esc(date)}</b></span></div>
 <div class="v">Mã xác thực: <b>${esc(cert.code)}</b> · Kiểm tra tại mục Chứng chỉ → "Xác thực chứng chỉ" trên Learnify</div></div></body></html>`);
 w.document.close();w.focus();(w.document.fonts&&w.document.fonts.ready?Promise.race([w.document.fonts.ready,new Promise(r=>setTimeout(r,2500))]):Promise.resolve()).then(()=>setTimeout(()=>w.print(),300))}

function VerifyBox({api}){
 const[code,setCode]=useState('');const[res,setRes]=useState(null);const[busy,setBusy]=useState(false);
 const submit=async e=>{e.preventDefault();const c=code.trim();if(!c||busy)return;setBusy(true);setRes(null);
  try{setRes({ok:true,...await api('/certificates/verify/'+encodeURIComponent(c))})}catch(err){setRes({ok:false,message:err.message})}finally{setBusy(false)}};
 return <section className="panel cert-verify"><div className="cv-head"><span className="ico-tile tone-green"><ShieldCheck size={18}/></span><div><h3>Xác thực chứng chỉ</h3><p>Nhập mã trên chứng chỉ (dạng LFY-XXXX-XXXX-XXXX) để kiểm tra chứng chỉ có thật và do Learnify cấp.</p></div></div>
  <form onSubmit={submit}><input value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="LFY-XXXX-XXXX-XXXX" maxLength={19} aria-label="Mã chứng chỉ" spellCheck={false}/><button className="primary" disabled={busy||!code.trim()}>{busy?'Đang kiểm tra…':'Kiểm tra'}</button></form>
  {res&&(res.ok?<div className="cv-res ok"><CheckCircle2 size={18}/><div><b>Chứng chỉ hợp lệ</b><span>{res.studentName} đã hoàn thành khóa học “{res.courseTitle}” · Giảng viên {res.teacherName} · Cấp ngày {new Date(res.issuedAt).toLocaleDateString('vi-VN')}</span></div></div>:<div className="cv-res bad"><XCircle size={18}/><div><b>Không xác thực được</b><span>{res.message}</span></div></div>)}
 </section>}

export function Certificates({enrollments,user,toast,onGoCourses,api}){
 const list=enrollments.filter(e=>e.course);const done=list.filter(doneOf),doing=list.filter(e=>!doneOf(e));const[busyId,setBusyId]=useState('');
 const issue=async e=>{const w=openCertWindow();if(!w){toast('Trình duyệt đang chặn cửa sổ mới, hãy cho phép rồi thử lại');return}
  setBusyId(e._id);try{const cert=await api('/certificates/issue/'+e.course._id,{method:'POST'});writeCertificate(w,cert)}catch(err){w.close();toast(err.message)}finally{setBusyId('')}};
 return <div className="pg">
  <div className="pg-sum"><div><b>{done.length}</b><small>Chứng chỉ đã đạt</small></div><div><b>{doing.length}</b><small>Khóa học đang học</small></div></div>
  <h3 className="pg-h">Chứng chỉ của bạn</h3>
  {done.length?<div className="cert-grid">{done.map(e=><div className="cert-card" key={e._id}><span className="cert-seal"><Award size={26}/></span><b>{e.course.title}</b><small>Giảng viên: {e.course.teacher?.name||'Learnify'}</small><span className="status-pill success"><CheckCircle2 size={12}/> Hoàn thành 100%</span>
   <button className="primary" disabled={busyId===e._id} onClick={()=>issue(e)}><Printer size={15}/> {busyId===e._id?'Đang tạo…':'Xem và in chứng chỉ'}</button></div>)}</div>
  :<div className="as-empty"><span><Award size={26}/></span><b>Chưa có chứng chỉ nào</b><p>Hoàn thành 100% một khóa học để nhận chứng chỉ của bạn.</p>{onGoCourses&&<button className="primary as-cta" style={{marginTop:14}} onClick={onGoCourses}>Khám phá khóa học</button>}</div>}
  {doing.length>0&&<><h3 className="pg-h">Đang trên đường chinh phục</h3><div className="pg-list">{doing.map(e=><div className="pg-row" key={e._id}><div><b>{e.course.title}</b><small>Còn {100-(e.progress||0)}% nữa để nhận chứng chỉ</small></div><div className="pg-bar"><i style={{width:(e.progress||0)+'%'}}/></div><span>{e.progress||0}%</span></div>)}</div></>}
  <VerifyBox api={api}/>
 </div>}

// ---------- Tiến độ học tập: chi tiết từng khóa ----------
export function ProgressPage({enrollments,avg,onOpen,onGoCourses}){
 const list=enrollments.filter(e=>e.course);
 if(!list.length)return <div className="as-empty"><span><BookOpen size={26}/></span><b>Chưa có dữ liệu tiến độ</b><p>Hãy ghi danh một khóa học để bắt đầu theo dõi hành trình của bạn.</p>{onGoCourses&&<button className="primary as-cta" style={{marginTop:14}} onClick={onGoCourses}>Khám phá khóa học</button>}</div>;
 const sorted=[...list].sort((a,b)=>(a.progress>=100)-(b.progress>=100)||(b.progress||0)-(a.progress||0));
 return <div className="pg"><div className="pg-top"><div className="progress-ring" style={{'--progress':avg}}><div><b>{avg}%</b><small>Trung bình</small></div></div>
  <div className="pg-sum"><div><b>{list.length}</b><small>Khóa học</small></div><div><b>{list.filter(doneOf).length}</b><small>Đã hoàn thành</small></div><div><b>{list.filter(e=>e.progress>0&&e.progress<100).length}</b><small>Đang học</small></div></div></div>
  <div className="pg-cards">{sorted.map(e=>{const total=e.course.lessons?.length||0,n=e.completedLessons?.length||0,p=e.progress||0;return <div className="pg-card" key={e._id}>
   <div className="pg-card-head"><b>{e.course.title}</b><span className={'status-pill '+(p>=100?'success':'')}>{p>=100?'Hoàn thành':p>0?'Đang học':'Chưa bắt đầu'}</span></div>
   <small>Giảng viên: {e.course.teacher?.name||'Learnify'} · {n}/{total} bài học</small>
   <div className="pg-line"><div className="bar"><i style={{width:p+'%'}}/></div><b>{p}%</b></div>
   <button className="secondary" onClick={()=>onOpen(e.course)}><Play size={14}/>{p>=100?'Xem lại khóa học':p>0?'Tiếp tục học':'Bắt đầu học'}</button></div>})}</div></div>}

// ---------- Trang chưa có dữ liệu: nói rõ đây là tính năng sắp ra mắt ----------
export function ComingSoon({kind}){
 const cfg=kind==='online'?{I:Radio,title:'Lớp học trực tuyến',text:'Tính năng học trực tiếp qua video đang được hoàn thiện. Khi ra mắt, bạn sẽ tham gia buổi học ngay tại đây.',pts:[[Video,'Học trực tiếp cùng giảng viên'],[CalendarDays,'Lịch buổi học hiển thị trên Lịch học'],[Bell,'Nhắc nhở trước giờ vào lớp']]}
 :{I:MessageCircle,title:'Tin nhắn',text:'Hộp thư đang được xây dựng. Tạm thời, bạn có thể liên hệ giảng viên qua email trong trang Hồ sơ hoặc Trung tâm trợ giúp.',pts:[[Users,'Nhắn tin với giảng viên và bạn học'],[Bell,'Thông báo khi có tin mới'],[Search,'Tìm lại cuộc trò chuyện dễ dàng']]};
 return <div className="soon"><span className="soon-ico"><cfg.I size={30}/></span><span className="soon-tag"><Sparkles size={12}/> SẮP RA MẮT</span><h3>{cfg.title}</h3><p>{cfg.text}</p><ul>{cfg.pts.map(([I,t])=><li key={t}><I size={16}/>{t}</li>)}</ul></div>}
