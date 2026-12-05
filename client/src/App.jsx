import React,{useEffect,useMemo,useState,useRef}from'react';
import{QUOTES}from'./quotes.js';
import NotesCard from'./Notes.jsx';
import{Certificates,ProgressPage,ComingSoon}from'./Pages.jsx';
import{StudentAssignments,TeacherAssignments,dueInfo}from'./Assignments.jsx';
import Messages from'./Messages.jsx';
import LivePage,{sessionStatus}from'./Live.jsx';
import CommandPalette from'./Palette.jsx';
import{TeacherOverview,CourseReviews}from'./Insights.jsx';
import{BookOpen,LayoutDashboard,GraduationCap,Radio,ClipboardList,Award,ChartNoAxesCombined,MessageCircle,CalendarDays,Settings,HelpCircle,LogOut,Search,Bell,Moon,Sun,ChevronLeft,ChevronRight,ArrowUpRight,Play,Clock,Flame,Users,CheckCircle2,Hourglass,Plus,BookMarked,Menu,X,Send,Eye,EyeOff,Trash2,Edit3,Download,FileText,Video,PanelLeftClose,ShieldCheck,LogOut as LogOutIcon,Mail,Lock,User as UserIcon,Phone,Sparkles,ArrowRight,Copy,Check,BellRing,Palette,LifeBuoy,ChevronDown,BadgeCheck,Fingerprint,CheckCheck,Inbox,AlertCircle,Command}from'lucide-react';

const API=import.meta.env.VITE_API_URL||'http://localhost:5000/api';
const ROLE_LABEL={admin:'Quản trị viên',teacher:'Giảng viên',student:'Sinh viên'};
const CATEGORY_LABEL={Development:'Lập trình',Data:'Dữ liệu',Design:'Thiết kế'};
// Chữ hiển thị ở đầu mỗi trang: [dòng nhỏ phía trên, tiêu đề, mô tả]. Khóa bên ngoài là tên trang dùng nội bộ, đừng đổi.
const PAGE_META={
'Tổng quan':['BẢNG ĐIỀU KHIỂN','','Sẵn sàng cho một ngày học thật hiệu quả chưa?'],
'Khóa học của tôi':['THƯ VIỆN KHÓA HỌC','Khóa học của tôi','Khám phá, ghi danh và tiếp tục những khóa học bạn yêu thích.'],
'Quản lý khóa học':['QUẢN LÝ NỘI DUNG','Quản lý khóa học','Tạo khóa học, thêm bài học và theo dõi học viên của bạn.'],
'Lớp học trực tuyến':['HỌC TRỰC TUYẾN','Lớp học trực tuyến','Tham gia các buổi học trực tiếp cùng giảng viên và bạn học.'],
'Bài tập':['NHIỆM VỤ HỌC TẬP','Bài tập','Nắm rõ hạn nộp, nộp bài và xem nhận xét từ giảng viên.'],
'Chứng chỉ':['THÀNH TỰU','Chứng chỉ','Thành quả học tập của bạn sẽ được ghi nhận tại đây.'],
'Tiến độ học tập':['TIẾN ĐỘ','Tiến độ học tập','Theo dõi chặng đường học của bạn qua từng khóa học.'],
'Tin nhắn':['HỘP THƯ','Tin nhắn','Trao đổi nhanh với giảng viên và bạn học.'],
'Lịch học':['LỊCH','Lịch học','Sắp xếp thời gian hợp lý để không bỏ lỡ buổi học nào.'],
'Chi tiết khóa học':['KHÓA HỌC','Chi tiết khóa học','Xem nội dung, bài học và thông tin của khóa học.'],
'Trung tâm quản trị':['QUẢN TRỊ HỆ THỐNG','Trung tâm quản trị','Quản lý tài khoản và theo dõi hoạt động của Learnify.'],
'Người dùng':['QUẢN TRỊ HỆ THỐNG','Người dùng','Quản lý tài khoản người dùng trên hệ thống.'],
'Thông tin':['HỒ SƠ','Thông tin tài khoản','Xem hồ sơ và thông tin đăng nhập của bạn.'],
'Cài đặt':['TÙY CHỈNH','Cài đặt','Điều chỉnh giao diện và các tùy chọn cá nhân.']};
const initial=name=>name?.split(' ').slice(-1)[0]?.[0]||'A';
// Bỏ dấu tiếng Việt để tìm kiếm "lap trinh" vẫn ra "Lập trình"
const norm=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
// Lời chào theo giờ trong ngày
const greeting=d=>{const h=d.getHours();return h<5?'Khuya rồi':h<11?'Chào buổi sáng':h<13?'Chào buổi trưa':h<18?'Chào buổi chiều':'Chào buổi tối'};
// Câu phụ dưới lời chào ở trang Tổng quan: có việc cần làm thì nêu việc đó, không thì chọn câu động viên theo buổi trong ngày.
const joinVi=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' và '+a[a.length-1];
const dashSub=(d,{todo=0,live=0,unread=0})=>{
  const parts=[];
  if(todo>0)parts.push(`${todo} bài tập cần nộp`);
  if(live>0)parts.push(`${live} buổi học đang diễn ra`);
  if(unread>0)parts.push(`${unread} tin nhắn chưa đọc`);
  if(parts.length)return `Bạn có ${joinVi(parts)}.`;
  const h=d.getHours();
  return h<5?'Khuya rồi, nhớ ngủ đủ giấc nhé.':h<11?'Bắt đầu ngày mới thật hiệu quả nhé!':h<13?'Nghỉ ngơi một chút rồi học tiếp nhé.':h<18?'Vẫn còn thời gian để hoàn thành mục tiêu hôm nay.':'Ôn lại một chút trước khi nghỉ ngơi nhé.';
};

// ===== THÊM MỚI: video, đọc docx, trình xem bài học, ô tải file =====
const videoEmbed=u=>{try{const x=new URL(String(u||'').trim());const h=x.hostname.replace(/^www\./,'').replace(/^m\./,'');let id='';
if(h==='youtu.be')id=x.pathname.slice(1);
else if(h==='youtube.com'||h==='music.youtube.com'||h==='youtube-nocookie.com'){if(x.pathname==='/watch')id=x.searchParams.get('v')||'';else{const m=x.pathname.match(/^\/(embed|shorts|live|v)\/([\w-]{11})/);if(m)id=m[2]}}
if(/^[\w-]{11}$/.test(id)){const t=parseInt(x.searchParams.get('t')||x.searchParams.get('start')||'0',10)||0;return{kind:'iframe',src:`https://www.youtube.com/embed/${id}?rel=0&modestbranding=1${t?`&start=${t}`:''}`,link:x.href}}
if(h==='vimeo.com'){const m=x.pathname.match(/\/(\d+)/);if(m)return{kind:'iframe',src:`https://player.vimeo.com/video/${m[1]}`,link:x.href}}
if(/\.(mp4|webm|ogg|mov|m4v)$/i.test(x.pathname))return{kind:'video',src:x.href,link:x.href};
if(x.protocol==='http:'||x.protocol==='https:')return{kind:'link',src:x.href,link:x.href};return null}catch{return null}};
const fmtSize=n=>!n?'':n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
const escHtml=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
// Đọc file .docx ngay trên trình duyệt (không cần thư viện ngoài): giải nén word/document.xml rồi chuyển sang HTML an toàn
function docxXmlToHtml(xml){
const doc=new DOMParser().parseFromString(xml,'application/xml');const kids=el=>Array.from(el.children);const on=el=>el&&!['0','false'].includes(el.getAttribute('w:val'));
const para=p=>{const pPr=kids(p).find(k=>k.nodeName==='w:pPr');const style=pPr?.getElementsByTagName('w:pStyle')[0]?.getAttribute('w:val')||'';const hm=/^Heading(\d)$/i.exec(style)||(/^Title$/i.test(style)?[0,0]:null);let html='';
for(const r of p.getElementsByTagName('w:r')){let t='';for(const c of kids(r)){if(c.nodeName==='w:t')t+=c.textContent;else if(c.nodeName==='w:tab')t+='\u00a0\u00a0\u00a0\u00a0';else if(c.nodeName==='w:br')t+='\n'}if(!t)continue;let h=escHtml(t).replace(/\n/g,'<br/>');const rp=kids(r).find(k=>k.nodeName==='w:rPr');if(rp){if(on(rp.getElementsByTagName('w:b')[0]))h=`<b>${h}</b>`;if(on(rp.getElementsByTagName('w:i')[0]))h=`<i>${h}</i>`;if(on(rp.getElementsByTagName('w:u')[0]))h=`<u>${h}</u>`}html+=h}
if(!html)return'<p>&nbsp;</p>';if(hm){const lv=Math.min((+hm[1]||0)+1,5);return`<h${lv}>${html}</h${lv}>`}
return pPr?.getElementsByTagName('w:numPr')[0]?`<p class="dx-li">• ${html}</p>`:`<p>${html}</p>`};
const body=doc.getElementsByTagName('w:body')[0];if(!body)return'';
return kids(body).map(n=>n.nodeName==='w:p'?para(n):n.nodeName==='w:tbl'?`<table>${kids(n).filter(r=>r.nodeName==='w:tr').map(tr=>`<tr>${kids(tr).filter(c=>c.nodeName==='w:tc').map(tc=>`<td>${kids(tc).filter(x=>x.nodeName==='w:p').map(para).join('')}</td>`).join('')}</tr>`).join('')}</table>`:'').join('')}
async function docxToHtml(buf){const u8=new Uint8Array(buf),dv=new DataView(buf);let e=u8.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('Không đọc được file Word này');
const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);
for(let i=0;i<n;i++){if(dv.getUint32(p,true)!==0x02014b50)break;const method=dv.getUint16(p+10,true),csize=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),el=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true);const name=new TextDecoder().decode(u8.subarray(p+46,p+46+nl));p+=46+nl+el+cl;if(name!=='word/document.xml')continue;
const start=off+30+dv.getUint16(off+26,true)+dv.getUint16(off+28,true);const data=u8.subarray(start,start+csize);
const xml=method===0?new TextDecoder().decode(data):await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();return docxXmlToHtml(xml)}
throw Error('Không tìm thấy nội dung trong file Word')}

// Ô "dấu cộng": bấm để chọn file hoặc kéo-thả file từ máy tính vào
function LessonDropzone({file,onFile}){const ref=useRef(null);const[over,setOver]=useState(false);
const pick=f=>{if(f)onFile(f)};
return <div className="lesson-drop-wrap"><input ref={ref} type="file" hidden accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.md,.png,.jpg,.jpeg,.gif,.webp" onChange={e=>{pick(e.target.files?.[0]);e.target.value=''}}/>
<div className={`lesson-drop ${over?'is-over':''} ${file?'has-file':''}`} role="button" tabIndex={0} onClick={()=>ref.current?.click()} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();ref.current?.click()}}} onDragOver={e=>{e.preventDefault();setOver(true)}} onDragLeave={()=>setOver(false)} onDrop={e=>{e.preventDefault();setOver(false);pick(e.dataTransfer.files?.[0])}}>
{file?<><span className="lesson-drop-icon"><FileText size={26}/></span><b>{file.name}</b><small>{fmtSize(file.size)} · bấm để chọn file khác</small></>:<><span className="lesson-drop-icon"><Plus size={30}/></span><b>Bấm vào đây hoặc kéo thả file vào</b><small>PDF, Word, PowerPoint, Excel, TXT, ảnh · tối đa 50 MB</small></>}</div>
{file&&<button type="button" className="lesson-drop-clear" onClick={()=>onFile(null)}>Gỡ file này</button>}</div>}

// Trình xem bài học: video (giống YouTube) hoặc tài liệu đọc (PDF/Word/ảnh/văn bản)
function LessonViewer({course,lesson,token,onClose,onComplete,canComplete,done}){
const[st,setSt]=useState({loading:true});const isVid=lesson.type==='video';
useEffect(()=>{const k=e=>{if(e.key==='Escape')onClose()};document.addEventListener('keydown',k);return()=>document.removeEventListener('keydown',k)},[]);
useEffect(()=>{let dead=false,url='';(async()=>{try{
if(isVid){const v=videoEmbed(lesson.url||lesson.content);if(!v)throw Error('Liên kết video không hợp lệ');if(!dead)setSt({kind:'video',v});return}
if(!lesson.file?.storedName){if(!dead)setSt({kind:'legacy'});return}
const r=await fetch(`${API}/courses/${course._id}/lessons/${lesson._id}/file`,{headers:{Authorization:'Bearer '+token}});
if(!r.ok){const d=await r.json().catch(()=>({}));throw Error(d.message||'Không tải được tài liệu')}
const blob=await r.blob();url=URL.createObjectURL(blob);const name=lesson.file.name.toLowerCase();
if(name.endsWith('.docx')){const html=await docxToHtml(await blob.arrayBuffer());if(!dead)setSt({kind:'docx',html,url});return}
if(name.endsWith('.pdf')){if(!dead)setSt({kind:'pdf',url});return}
if(/\.(png|jpe?g|gif|webp)$/.test(name)){if(!dead)setSt({kind:'image',url});return}
if(/\.(txt|md)$/.test(name)){const text=await blob.text();if(!dead)setSt({kind:'text',text,url});return}
if(!dead)setSt({kind:'other',url})}catch(e){if(!dead)setSt({error:e.message})}})();
return()=>{dead=true;if(url)URL.revokeObjectURL(url)}},[lesson._id]);
const download=()=>{if(!st.url)return;const a=document.createElement('a');a.href=st.url;a.download=lesson.file?.name||'tai-lieu';a.click()};
return <div className="lv-backdrop" onClick={onClose}><div className="lv-modal" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}>
<div className="lv-head"><div><span className="eyebrow">{isVid?'BÀI HỌC VIDEO':'TÀI LIỆU ĐỌC'}</span><h2>{lesson.title}</h2>{lesson.file?.name&&<small>{lesson.file.name} · {fmtSize(lesson.file.size)}</small>}</div><button className="modal-close lv-close" onClick={onClose} aria-label="Đóng"><X/></button></div>
<div className="lv-body">
{st.loading&&<div className="lv-state"><div className="lt-ring"/><p>Đang tải nội dung…</p></div>}
{st.error&&<div className="lv-state"><p>{st.error}</p></div>}
{st.kind==='video'&&(st.v.kind==='iframe'?<div className="lv-video"><iframe src={st.v.src} title={lesson.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/></div>:st.v.kind==='video'?<div className="lv-video"><video src={st.v.src} controls controlsList="nodownload" playsInline/></div>:<div className="lv-state"><p>Liên kết này chưa hỗ trợ phát trực tiếp trong Learnify.</p><a className="primary" href={st.v.link} target="_blank" rel="noreferrer">Mở liên kết video</a></div>)}
{st.kind==='pdf'&&<iframe className="lv-pdf" src={st.url} title={lesson.title}/>}
{st.kind==='docx'&&<article className="lv-doc" dangerouslySetInnerHTML={{__html:st.html||'<p>Tài liệu không có nội dung văn bản.</p>'}}/>}
{st.kind==='image'&&<img className="lv-image" src={st.url} alt={lesson.title}/>}
{st.kind==='text'&&<pre className="lv-text">{st.text}</pre>}
{st.kind==='other'&&<div className="lv-state"><p>Định dạng này chưa thể xem trực tiếp. Hãy tải về để mở bằng ứng dụng phù hợp trên máy của bạn.</p></div>}
{st.kind==='legacy'&&<div className="lv-state">{lesson.content&&<p style={{whiteSpace:'pre-wrap'}}>{lesson.content}</p>}{lesson.url&&<a className="primary" href={lesson.url} target="_blank" rel="noreferrer">Mở liên kết</a>}{!lesson.content&&!lesson.url&&<p>Bài học này chưa có nội dung.</p>}</div>}
</div>
<div className="lv-foot"><span>{course.title}</span><div>{st.url&&<button className="secondary" onClick={download}><Download size={15}/> Tải về</button>}{canComplete&&(done?<span className="lesson-done"><CheckCircle2 size={15}/> Đã hoàn thành</span>:<button className="primary" onClick={onComplete}><CheckCircle2 size={15}/> Đánh dấu hoàn thành</button>)}</div></div>
</div></div>}

// ===== THÊM MỚI: màn loading sau đăng nhập + màn nhập PIN cho admin =====
function LoadingScreen({dark,name,loaded,minDone,leaving}){
const[m,setM]=useState(false);useEffect(()=>{const t=requestAnimationFrame(()=>setM(true));return()=>cancelAnimationFrame(t)},[]);
const steps=[['Xác thực tài khoản',true],['Tải khóa học và tiến độ',loaded],['Chuẩn bị không gian học tập',loaded&&minDone]];
const pct=!m?4:!loaded?46:minDone?100:82;const sub=!loaded?'Đang tải dữ liệu của bạn…':minDone?'Hoàn tất, mời bạn vào học!':'Sắp xong rồi, chờ chút nhé…';
return <div className={`ld-screen ${dark?'is-dark':''} ${leaving?'is-leaving':''}`} role="status" aria-live="polite"><div className="ld-aurora"><i/><i/><i/></div>
<div className="ld-card"><div className="ld-logo"><span className="ld-halo"/><span className="ld-halo ld-halo-2"/><div className="ld-mark"><BookOpen size={30}/></div></div>
<div className="ld-hello">Xin chào{name?`, ${name}`:''}</div><h2>Đang chuẩn bị mọi thứ cho bạn</h2><p className="ld-sub">{sub}</p>
<ul className="ld-steps">{steps.map(([t,done],i)=>{const active=!done&&steps.slice(0,i).every(x=>x[1]);return <li key={t} className={done?'is-done':active?'is-active':''}><span className="ld-dot">{done?<CheckCircle2 size={17}/>:active?<i className="ld-spin"/>:null}</span>{t}</li>})}</ul>
<div className="ld-bar"><span style={{width:pct+'%'}}/></div><div className="ld-caption">LEARNIFY · HỌC TẬP KHÔNG GIỚI HẠN</div></div></div>}

function AdminPinGate({user,dark,pin,setPin,busy,error,onSubmit,onLogout}){
const ref=useRef(null);
useEffect(()=>{if(!busy)ref.current?.focus()},[busy,error]);
useEffect(()=>{if(pin.length===6&&!busy)onSubmit({preventDefault(){}})},[pin]);
return <div className={`ld-screen pg-screen ${dark?'is-dark':''}`}><div className="ld-aurora"><i/><i/><i/></div>
<form className="ld-card pg-card" onSubmit={onSubmit} autoComplete="off"><div className="pg-icon"><ShieldCheck size={30}/></div>
<span className="pg-eyebrow">KHU VỰC HẠN CHẾ · DÀNH CHO QUẢN TRỊ</span><h2>Xác minh quản trị viên</h2>
<p className="ld-sub">Xin chào {user?.name||'quản trị viên'}, vui lòng nhập mã PIN gồm 6 chữ số để vào hệ thống. Phiên quản trị sẽ tự động hết hạn sau 10 phút.</p>
<div className={`pg-boxes ${error?'is-error':''} ${busy?'is-busy':''}`} onClick={()=>ref.current?.focus()}>{[0,1,2,3,4,5].map(i=><span key={i} className={`pg-box ${pin[i]?'is-filled':''} ${!busy&&pin.length===i?'is-active':''}`}>{pin[i]?'•':''}</span>)}
<input ref={ref} className="pg-input" type="password" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={pin} disabled={busy} aria-label="Mã PIN quản trị" onChange={e=>setPin(e.target.value.replace(/\D/g,'').slice(0,6))}/></div>
<div className="pg-msg" aria-live="polite">{busy?<span className="pg-busy"><i className="ld-spin"/> Đang xác minh…</span>:error?<span className="pg-err">{error}</span>:<span>Nhập đủ 6 chữ số, hệ thống sẽ tự động xác minh.</span>}</div>
<button type="button" className="pg-logout" onClick={onLogout}><LogOutIcon size={15}/> Đăng xuất</button></form></div>}

// ===== Trang đăng nhập / đăng ký (giao diện mới, logic vẫn do App xử lý qua props) =====
function LoginScreen({loginMode,setLoginMode,form,setForm,busy,onSubmit,notice,dark,setDark}){
 const[showPw,setShowPw]=useState(false);const[qi,setQi]=useState(()=>Math.floor(Math.random()*QUOTES.length));
 useEffect(()=>{const t=setInterval(()=>setQi(i=>(i+1)%QUOTES.length),7000);return()=>clearInterval(t)},[]);
 const q=QUOTES[qi]||['',''];const role=form.role||'student';
 const stars=useMemo(()=>Array.from({length:38},(_,i)=>({x:(i*37.7+11)%100,y:(i*61.3+i*i*2.9)%100,z:1+(i%3),d:(i%9)*.55})),[]);
 const set=k=>e=>setForm({...form,[k]:e.target.value});
 const switchMode=v=>{if(v===loginMode)return;setLoginMode(v);setForm({});setShowPw(false)};
 return <div className="lg">
  <section className="lg-visual"><div className="lg-mesh"><i/><i/><i/><i/></div><div className="lg-grid"/>
   <div className="lg-stars" aria-hidden="true">{stars.map((t,i)=><i key={i} style={{left:t.x+'%',top:t.y+'%',width:t.z,height:t.z,animationDelay:t.d+'s'}}/>)}</div>
   <div className="lg-brand"><span className="lg-brand-mark"><BookOpen size={21}/></span><span>learnify<b>.</b></span></div>
   <div className="lg-stage" aria-hidden="true"><div className="lg-orbit o1"><i/></div><div className="lg-orbit o2"><i/></div><div className="lg-orbit o3"><i/></div><div className="lg-sun"/>
    <div className="lg-float f1"><svg width="42" height="42" viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="5"/><circle cx="22" cy="22" r="18" fill="none" stroke="#6cf0d6" strokeWidth="5" strokeLinecap="round" strokeDasharray="113" strokeDashoffset="32" transform="rotate(-90 22 22)"/></svg><div><b>Python cho người mới</b><small>Bài 8/11 · 72%</small></div></div>
    <div className="lg-float f2"><span className="lg-float-ico"><Flame size={18}/></span><div><b>7 ngày liên tiếp</b><small>Giữ lửa học tập!</small></div></div>
    <div className="lg-float f3"><div className="lg-avatars"><i/><i/><i/><i/></div><div><b>Cùng học, cùng tiến</b><small>Cộng đồng Learnify</small></div></div>
   </div>
   <div className="lg-bottom"><div className="lg-copy"><span className="lg-kicker"><Sparkles size={13}/> KHÔNG GIAN ĐỂ PHÁT TRIỂN</span><h1>Tri thức mở lối<br/><em>cho mọi khả năng.</em></h1><p>Mỗi hành trình đều bắt đầu từ một ý tưởng. Hãy khám phá, học hỏi và biến sự tò mò thành năng lực thật sự của bạn.</p></div>
    <figure className="lg-quote" key={qi}><blockquote>“{q[0]}”</blockquote><figcaption>— {q[1]}</figcaption></figure></div>
   <div className="lg-foot"><span/> HỌC · SÁNG TẠO · TỎA SÁNG</div>
  </section>
  <section className="lg-panel"><div className="lg-pglow a"/><div className="lg-pglow b"/>
   <button type="button" className="lg-theme" onClick={()=>setDark(!dark)} aria-label="Đổi giao diện sáng/tối" title="Đổi giao diện">{dark?<Sun size={18}/>:<Moon size={18}/>}</button>
   <div className="lg-card" key={loginMode?'in':'up'}>
    <div className="lg-card-brand"><span className="lg-brand-mark"><BookOpen size={19}/></span><span>learnify<b>.</b></span></div>
    <div className="lg-tabs" role="tablist"><span className="lg-tab-ind" style={{transform:`translateX(${loginMode?0:100}%)`}}/><button type="button" role="tab" aria-selected={loginMode} className={loginMode?'on':''} onClick={()=>switchMode(true)}>Đăng nhập</button><button type="button" role="tab" aria-selected={!loginMode} className={!loginMode?'on':''} onClick={()=>switchMode(false)}>Đăng ký</button></div>
    <h2>{loginMode?'Chào mừng trở lại.':'Bắt đầu hành trình của bạn.'}</h2>
    <p className="lg-sub">{loginMode?'Đăng nhập để tiếp tục hành trình học tập.':'Chỉ mất một phút để tạo tài khoản và bắt đầu khám phá Learnify.'}</p>
    <form className="lg-form" onSubmit={onSubmit}>
     {!loginMode&&<div className="lg-reg">
      <label className="lg-field wide"><span>Họ và tên</span><div className="lg-input"><UserIcon size={17}/><input required placeholder="Nguyễn Văn A" autoComplete="name" value={form.name||''} onChange={set('name')}/></div></label>
      <label className="lg-field"><span>Ngày sinh</span><div className="lg-input"><CalendarDays size={17}/><input type="date" required value={form.dateOfBirth||''} onChange={set('dateOfBirth')}/></div></label>
      <label className="lg-field"><span>Số điện thoại</span><div className="lg-input"><Phone size={17}/><input type="tel" required placeholder="09xxxxxxxx" autoComplete="tel" value={form.phone||''} onChange={set('phone')}/></div></label>
      <div className="lg-field wide"><span>Vai trò của bạn</span><div className="lg-roles" role="radiogroup">{[['student','Sinh viên',GraduationCap],['teacher','Giảng viên',Users]].map(([v,l,I])=><button type="button" key={v} role="radio" aria-checked={role===v} className={role===v?'on':''} onClick={()=>setForm({...form,role:v})}><I size={16}/>{l}</button>)}</div></div>
     </div>}
     <label className="lg-field"><span>Email</span><div className="lg-input"><Mail size={17}/><input type="email" required placeholder="name@gmail.com" autoComplete="email" value={form.email||''} onChange={set('email')}/></div></label>
     <label className="lg-field"><span>Mật khẩu</span><div className="lg-input"><Lock size={17}/><input type={showPw?'text':'password'} required minLength={loginMode?6:8} placeholder={loginMode?'Nhập mật khẩu của bạn':'Tối thiểu 8 ký tự'} autoComplete={loginMode?'current-password':'new-password'} value={form.password||''} onChange={set('password')}/><button type="button" className="lg-eye" onClick={()=>setShowPw(!showPw)} aria-label={showPw?'Ẩn mật khẩu':'Hiện mật khẩu'} tabIndex={-1}>{showPw?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>
     <button className="lg-submit" disabled={busy}><span className="lg-submit-shine"/>{busy?<><i className="lg-spin"/> Đang xử lý…</>:<>{loginMode?'Đăng nhập':'Tạo tài khoản'} <ArrowRight size={18}/></>}</button>
    </form>
    <small className="lg-foot-note">© 2026 Learnify · Học tập thông minh, phát triển vững vàng.</small>
   </div>
  </section>
  {notice&&<div className="toast">{notice}</div>}
 </div>}

// ===== TRUNG TÂM TRỢ GIÚP: chủ đề + câu hỏi thường gặp =====
const HELP_TOPICS=[
{icon:BookOpen,tone:'blue',title:'Khóa học & ghi danh',desc:'Tìm khóa học, ghi danh và bắt đầu học ngay.',page:'Khóa học của tôi'},
{icon:ClipboardList,tone:'orange',title:'Bài tập & bài nộp',desc:'Xem hạn nộp, nộp bài và chỉnh sửa bài làm.',page:'Bài tập'},
{icon:ChartNoAxesCombined,tone:'green',title:'Tiến độ học tập',desc:'Theo dõi mức độ hoàn thành của từng khóa học.',page:'Tiến độ học tập'},
{icon:Settings,tone:'purple',title:'Tài khoản & giao diện',desc:'Hồ sơ cá nhân và giao diện sáng/tối.',page:'Cài đặt'}];
const FAQS=[
{q:'Làm sao để ghi danh một khóa học?',a:'Mở khóa học bạn quan tâm (từ trang Tổng quan hoặc ô tìm kiếm ở thanh trên cùng), sau đó bấm "Ghi danh khóa học". Ngay khi ghi danh xong, các bài học sẽ sẵn sàng để bạn bắt đầu.'},
{q:'Tôi nộp bài tập như thế nào?',a:'Vào mục Bài tập, nhập nội dung bài làm hoặc dán liên kết (Google Drive, GitHub…) rồi bấm "Nộp bài tập". Bạn có thể chỉnh sửa bài đã nộp cho đến khi giảng viên chấm điểm.'},
{q:'Vì sao tôi không sửa hoặc nộp được bài?',a:'Bài tập sẽ bị khóa khi đã được chấm điểm, hoặc khi quá hạn hơn một ngày mà bạn chưa nộp. Nếu cần mở lại, bạn hãy liên hệ giảng viên nhé.'},
{q:'Tìm khóa học có cần gõ dấu tiếng Việt không?',a:'Không cần. Bạn có thể gõ không dấu, ví dụ "lap trinh" vẫn tìm được khóa học "Lập trình".'},
{q:'Làm sao đổi giao diện sáng / tối?',a:'Bấm công tắc mặt trời / mặt trăng ở thanh trên cùng, hoặc vào Cài đặt để chọn giao diện. Learnify sẽ ghi nhớ lựa chọn của bạn trên thiết bị này.'},
{q:'Tham gia lớp học trực tuyến như thế nào?',a:'Vào mục Lớp học trực tuyến để xem lịch các buổi học của khóa bạn đã ghi danh. Khi đến giờ (hoặc trước 15 phút), bấm "Vào lớp" để mở phòng học. Giảng viên có thể lên lịch buổi học mới ngay tại đó.'},
{q:'Tôi nhắn tin với ai được?',a:'Bạn nhắn tin được với giảng viên và các bạn cùng khóa học đã ghi danh. Vào mục Tin nhắn, bấm "Mới" để chọn người cần trò chuyện. Tin mới sẽ tự động hiện ra, không cần tải lại trang.'},
{q:'Làm sao xác thực chứng chỉ?',a:'Mỗi chứng chỉ có một mã dạng LFY-XXXX-XXXX-XXXX. Bất kỳ ai cũng có thể nhập mã này ở mục Chứng chỉ → Xác thực chứng chỉ để kiểm tra chứng chỉ có thật.'},
{q:'Phím tắt nào giúp tôi thao tác nhanh hơn?',a:'Nhấn Ctrl + K (hoặc ⌘ + K trên Mac) để mở bảng lệnh: gõ tên trang hoặc khóa học rồi nhấn Enter để đi tới ngay. Nhấn / để chuyển nhanh tới ô tìm kiếm.'},
{q:'Thông báo hoạt động như thế nào?',a:'Chuông thông báo nhắc bạn về các bài tập chưa nộp và tiến độ những khóa học đang theo. Bấm vào một thông báo để đi tới mục tương ứng, hoặc bấm "Đọc tất cả" để đánh dấu đã đọc.'}];

export default function App(){
const[token,setToken]=useState(localStorage.token||'');const[user,setUser]=useState(JSON.parse(localStorage.user||'null'));const[dark,setDark]=useState(localStorage.theme==='dark');const[page,setPage]=useState('Tổng quan');const[navOpen,setNavOpen]=useState(true);const[search,setSearch]=useState('');const[courses,setCourses]=useState([]);const[mine,setMine]=useState([]);const[enrollments,setEnrollments]=useState([]);const[assignments,setAssignments]=useState([]);const[stats,setStats]=useState({});const[users,setUsers]=useState([]);const[notice,setNotice]=useState('');const[modal,setModal]=useState('');const[selected,setSelected]=useState(null);const[busy,setBusy]=useState(false);const[loginMode,setLoginMode]=useState(true);const[form,setForm]=useState({});const[adminPin,setAdminPin]=useState('');const[adminGateToken,setAdminGateToken]=useState('');const[adminGateBusy,setAdminGateBusy]=useState(false);const[enteringDashboard,setEnteringDashboard]=useState(false);const[dashboardLoaded,setDashboardLoaded]=useState(false);const[transitionMinDone,setTransitionMinDone]=useState(false);const[profileMenuOpen,setProfileMenuOpen]=useState(false);const profileMenuRef=useRef(null);const searchRef=useRef(null);const[notificationOpen,setNotificationOpen]=useState(false);const[helpOpen,setHelpOpen]=useState(false);const[readNotifications,setReadNotifications]=useState(()=>JSON.parse(localStorage.getItem('learnify_read_notifications')||'[]'));const[now,setNow]=useState(()=>new Date());const[cat,setCat]=useState('');

const api=async(path,opts={})=>{const r=await fetch(API+path,{...opts,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(adminGateToken?{'X-Admin-Gateway':adminGateToken}:{}),...opts.headers}});const d=await r.json().catch(()=>({}));if(r.status===423){setAdminGateToken('');setPinError(d.message||'Phiên quản trị đã hết hạn. Vui lòng nhập lại mã PIN.')}if(!r.ok)throw Error(d.message||'Đã có lỗi xảy ra, vui lòng thử lại');return d};
const toast=s=>{setNotice(s);setTimeout(()=>setNotice(''),3000)};
// ===== THÊM MỚI: trạng thái & thao tác cho bài học (tải file, xem, xóa) =====
const[pinError,setPinError]=useState('');const[ltLeaving,setLtLeaving]=useState(false);const[lessonFile,setLessonFile]=useState(null);const[uploading,setUploading]=useState(false);const[viewer,setViewer]=useState(null);
const[paletteOpen,setPaletteOpen]=useState(false);const[unreadMsgs,setUnreadMsgs]=useState(0);const[liveSessions,setLiveSessions]=useState([]);const[chatPeer,setChatPeer]=useState(null);
const reloadLive=async()=>{try{setLiveSessions(await api('/live'))}catch{}};
useEffect(()=>{if(!selected)return;const fresh=[...mine,...courses].find(c=>c._id===selected._id);if(fresh&&JSON.stringify(fresh.lessons)!==JSON.stringify(selected.lessons))setSelected(fresh)},[courses,mine]);
const completeLesson=async l=>{try{await api(`/learning/lessons/${selected._id}/${l._id}/complete`,{method:'PATCH'});toast('Đã cập nhật tiến độ học tập');load()}catch(e){toast(e.message)}};
const deleteLesson=async l=>{if(!isOwner(selected)){toast('Chỉ giảng viên của khóa học hoặc quản trị viên mới được xóa bài học.');return}if(!window.confirm(`XÓA BÀI HỌC\n\nBạn có chắc muốn xóa "${l.title}"?\nThao tác này không thể hoàn tác.`))return;try{const d=await api(`/courses/${selected._id}/lessons/${l._id}`,{method:'DELETE'});setSelected(s=>({...d.course,teacher:s.teacher}));toast('Đã xóa bài học');load()}catch(e){toast(e.message)}};
const submitLesson=async e=>{e.preventDefault();if(uploading)return;const type=form.type||'reading';try{setUploading(true);let d;
if(type==='video'){const url=(form.url||'').trim();if(!videoEmbed(url)){toast('Liên kết video không hợp lệ');return}d=await api(`/courses/${selected._id}/lessons`,{method:'POST',body:JSON.stringify({title:form.title,type:'video',url})})}
else{if(!lessonFile){toast('Vui lòng chọn file tài liệu cần tải lên');return}if(lessonFile.size>50*1024*1024){toast('File quá lớn (tối đa 50 MB)');return}
const r=await fetch(`${API}/courses/${selected._id}/lessons/upload?name=${encodeURIComponent(lessonFile.name)}&title=${encodeURIComponent(form.title||'')}`,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/octet-stream'},body:lessonFile});d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.message||'Tải file lên thất bại')}
setSelected(s=>({...d,teacher:s.teacher}));setModal('');setForm({});setLessonFile(null);toast('Đã thêm bài học');load()}catch(err){toast(err.message)}finally{setUploading(false)}};

const load=async()=>{try{const [c]=await Promise.all([api('/courses')]);setCourses(c);if(token){if(user?.role==='student'){const[e,a]=await Promise.all([api('/learning/enrollments'),api('/learning/assignments/student')]);setEnrollments(e);setAssignments(a);}else{setMine(await api('/courses/mine'));}}}catch(e){toast(e.message)}finally{if(token)setDashboardLoaded(true)}if(token)reloadLive()};

useEffect(()=>{const k=e=>{const t=e.target,typing=t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable);if(e.key==='/'&&!typing&&!e.ctrlKey&&!e.metaKey){e.preventDefault();searchRef.current?.focus()}};document.addEventListener('keydown',k);return()=>document.removeEventListener('keydown',k)},[]);
useEffect(()=>{const k=e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&String(e.key).toLowerCase()==='k'){if(!localStorage.getItem('token'))return;e.preventDefault();setPaletteOpen(v=>!v)}};document.addEventListener('keydown',k);return()=>document.removeEventListener('keydown',k)},[]);
useEffect(()=>{if(page!=='Tin nhắn')setChatPeer(null)},[page]);
// Số tin nhắn chưa đọc (huy hiệu ở thanh điều hướng), cập nhật mỗi 30 giây khi tab đang mở
useEffect(()=>{if(!token||!user||(user.role==='admin'&&!adminGateToken)){setUnreadMsgs(0);return}let dead=false;const f=()=>api('/messages/unread-count').then(d=>{if(!dead)setUnreadMsgs(d.count)}).catch(()=>{});f();const t=setInterval(()=>{if(!document.hidden)f()},30000);return()=>{dead=true;clearInterval(t)}},[token,user?.id,adminGateToken]);
useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';localStorage.theme=dark?'dark':'light';document.querySelector('meta[name=theme-color]')?.setAttribute('content',dark?'#101522':'#f3f5fa')},[dark]);
// Chỉ cập nhật mỗi phút để đổi lời chào (đồng hồ chạy từng giây nằm riêng trong <LiveClock/>)
useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),60000);return()=>clearInterval(timer)},[]);
useEffect(()=>{load()},[token,user?.role]);
useEffect(()=>{if(!enteringDashboard)return;setTransitionMinDone(false);setLtLeaving(false);const timer=setTimeout(()=>setTransitionMinDone(true),1300);return()=>clearTimeout(timer)},[enteringDashboard]);
useEffect(()=>{if(!(enteringDashboard&&dashboardLoaded&&transitionMinDone&&token))return;setLtLeaving(true);const t=setTimeout(()=>{setEnteringDashboard(false);setLtLeaving(false)},450);return()=>clearTimeout(t)},[enteringDashboard,dashboardLoaded,transitionMinDone,token]);
useEffect(()=>{const onPointerDown=e=>{if(profileMenuRef.current&&!profileMenuRef.current.contains(e.target))setProfileMenuOpen(false)};const onKeyDown=e=>{if(e.key==='Escape')setProfileMenuOpen(false)};document.addEventListener('mousedown',onPointerDown);document.addEventListener('keydown',onKeyDown);return()=>{document.removeEventListener('mousedown',onPointerDown);document.removeEventListener('keydown',onKeyDown)}},[]);

const login=async(e)=>{e.preventDefault();if(busy)return;setBusy(true);try{let payload;if(loginMode){payload={email:(form.email||'').trim(),password:form.password||''};}else{payload={name:(form.name||'').trim(),dateOfBirth:form.dateOfBirth||'',phone:(form.phone||'').trim(),email:(form.email||'').trim(),password:form.password||'',role:form.role||'student'};if(!payload.name||!payload.dateOfBirth||!payload.phone||!payload.email||!payload.password||!payload.role){toast('Vui lòng nhập đầy đủ thông tin đăng ký');return;}if(payload.password.length<8){toast('Mật khẩu cần có ít nhất 8 ký tự');return;}}const d=await api(loginMode?'/auth/login':'/auth/register',{method:'POST',body:JSON.stringify(payload)});setDashboardLoaded(false);setTransitionMinDone(false);setPinError('');setLtLeaving(false);setEnteringDashboard(d.user?.role!=='admin');setToken(d.token);setUser(d.user);localStorage.setItem('token',d.token);localStorage.setItem('user',JSON.stringify(d.user));setAdminGateToken('');setAdminPin('');setPage('Tổng quan');setForm({});toast('Chào mừng bạn đến với Learnify!')}catch(e){setEnteringDashboard(false);toast(e.message||'Không thể xử lý yêu cầu, vui lòng thử lại')}finally{setBusy(false)}};
const logout=()=>{setEnteringDashboard(false);setDashboardLoaded(false);localStorage.removeItem('token');localStorage.removeItem('user');setToken('');setUser(null);setPage('Tổng quan')};

const unlockAdmin=async e=>{e.preventDefault();if(adminGateBusy)return;setAdminGateBusy(true);try{const d=await api('/admin/gateway/unlock',{method:'POST',body:JSON.stringify({pin:adminPin})});const gatewayToken=d.gatewayToken;if(!gatewayToken)throw Error('Máy chủ không trả về mã phiên quản trị.');setPinError('');setAdminGateToken(gatewayToken);setAdminPin('');setTransitionMinDone(false);setLtLeaving(false);setEnteringDashboard(true);const gatewayHeaders={'X-Admin-Gateway':gatewayToken};const [st,us]=await Promise.all([api('/admin/stats',{headers:gatewayHeaders}),api('/admin/users',{headers:gatewayHeaders})]);setStats(st);setUsers(us);toast('Đã mở khóa trung tâm quản trị trong 10 phút.')}catch(e){setAdminGateToken('');setAdminPin('');setStats({});setUsers([]);setPinError(e.message);toast(e.message)}finally{setAdminGateBusy(false)}};
const lockAdmin=()=>{setAdminGateToken('');setAdminPin('');setUsers([]);setStats({});setPage('Tổng quan');toast('Đã khóa trung tâm quản trị.')};
const deleteUser=async(u)=>{if(user?.role!=='admin'){toast('Chỉ quản trị viên mới có quyền xóa tài khoản.');return;}if(u?.isSuperAdmin){toast('Không thể xóa tài khoản Super Admin.');return;}if((u?._id||u?.id)===(user?._id||user?.id)){toast('Không thể tự xóa tài khoản đang đăng nhập.');return;}const ok=window.confirm(`XÓA TÀI KHOẢN\n\nBạn có chắc muốn xóa tài khoản của ${u?.name||u?.email}?\nEmail: ${u?.email||'Không rõ'}\n\nThao tác này không thể hoàn tác.`);if(!ok)return;try{await api('/admin/users/'+u._id,{method:'DELETE'});setUsers(prev=>prev.filter(x=>x._id!==u._id));try{setStats(await api('/admin/stats'))}catch{}toast('Đã xóa tài khoản '+(u?.name||u?.email||''));}catch(e){toast(e.message||'Không thể xóa tài khoản.')}};
const toggleUser=async u=>{try{await api('/admin/users/'+u._id,{method:'PATCH',body:JSON.stringify({isActive:!u.isActive})});setUsers(await api('/admin/users'));toast('Đã cập nhật tài khoản')}catch(e){toast(e.message)}};

const enroll=async c=>{try{await api(`/courses/${c._id}/enroll`,{method:'POST'});toast('Ghi danh thành công! Chúc bạn học thật vui');load()}catch(e){toast(e.message)}};
const createCourse=async e=>{e.preventDefault();try{await api('/courses',{method:'POST',body:JSON.stringify({...form,lessons:[]})});setModal('');setForm({});toast('Đã tạo khóa học');load()}catch(e){toast(e.message)}};
const addLesson=async e=>{e.preventDefault();try{await api(`/courses/${selected._id}/lessons`,{method:'POST',body:JSON.stringify(form)});setModal('');toast('Đã thêm bài học');load()}catch(e){toast(e.message)}};
const createAssignment=async e=>{e.preventDefault();try{await api('/learning/assignments',{method:'POST',body:JSON.stringify({...form,course:selected._id})});setModal('');setForm({});setPage('Bài tập');toast('Đã giao bài tập')}catch(e){toast(e.message)}};

const isStudent=user?.role==='student';
const[notifTab,setNotifTab]=useState('all');const[helpQuery,setHelpQuery]=useState('');const[faqOpen,setFaqOpen]=useState(0);const[idCopied,setIdCopied]=useState(false);
const toggleTheme=()=>{const r=document.documentElement;r.classList.add('theme-anim');setDark(d=>!d);setTimeout(()=>r.classList.remove('theme-anim'),500)};
const openHelp=()=>{setHelpQuery('');setFaqOpen(0);setHelpOpen(true);setNotificationOpen(false);setProfileMenuOpen(false)};
const copyAccountId=async()=>{try{await navigator.clipboard.writeText(String(user?._id||user?.id||''));setIdCopied(true);setTimeout(()=>setIdCopied(false),1800)}catch{toast('Không thể sao chép mã tài khoản')}};
const pendingCount=(assignments||[]).filter(a=>!a.submission).length;
const todoCount=(assignments||[]).filter(a=>!a.submission&&!dueInfo(a).overdue).length;
const faqList=FAQS.filter(f=>!helpQuery.trim()||norm(f.q+' '+f.a).includes(norm(helpQuery.trim())));
useEffect(()=>{if(!helpOpen)return;const onKey=e=>{if(e.key==='Escape')setHelpOpen(false)};document.addEventListener('keydown',onKey);return()=>document.removeEventListener('keydown',onKey)},[helpOpen]);
// Admin quản lý được mọi khóa học, giảng viên chỉ quản lý khóa học của chính mình
const isOwner=c=>user?.role==='admin'||String(c?.teacher?._id||c?.teacher||'')===String(user?._id||user?.id||'');
// Được phép hiện nút "Tạo khóa học" (chỉ giảng viên/admin, chỉ ở 2 trang khóa học)
const canCreateCourse=!isStudent&&(page==='Khóa học của tôi'||page==='Quản lý khóa học');

// Tìm kiếm: không phân biệt hoa thường, không phân biệt dấu
const q=norm(search.trim());
const match=c=>(!q||norm(`${c.title} ${c.description} ${c.category} ${CATEGORY_LABEL[c.category]||''} ${c.teacher?.name||''}`).includes(q))&&(!cat||c.category===cat);
const filtered=courses.filter(match);
// Giảng viên chỉ thấy khóa học của mình; sinh viên thấy tất cả
const listForPage=(page==='Quản lý khóa học'||user?.role==='teacher')?mine.filter(match):filtered;
// Gõ vào ô tìm kiếm ở trang khác thì tự chuyển sang trang danh sách khóa học
const onSearch=v=>{setSearch(v);if(v.trim()&&page!=='Khóa học của tôi'&&page!=='Quản lý khóa học')setPage('Khóa học của tôi')};

const enrolledIds=enrollments.map(e=>e.course?._id);
const progressOf=id=>enrollments.find(e=>String(e.course?._id||e.course)===String(id))?.progress;
const withProgress=c=>isStudent&&enrolledIds.includes(c._id)?{...c,progress:progressOf(c._id)||0}:c;
const doneCount=enrollments.filter(e=>(e.progress||0)>=100).length,doingCount=enrollments.filter(e=>e.progress>0&&e.progress<100).length,notStartedCount=enrollments.length-doneCount-doingCount;
const totalLessons=mine.reduce((t,c)=>t+(c.lessons?.length||0),0);
const avg=enrollments.length?Math.round(enrollments.reduce((a,e)=>a+(e.progress||0),0)/enrollments.length):0;
const notificationItems=[...(assignments||[]).filter(a=>!a.submission).slice(0,5).map(a=>({id:'assignment-'+a._id,title:'Bài tập cần nộp',body:a.title||'Bạn có một bài tập mới cần xử lý',time:a.dueDate?'Hạn nộp: '+new Date(a.dueDate).toLocaleDateString('vi-VN'):'Có bài tập mới',target:'Bài tập',icon:'assignment'})),...(liveSessions||[]).filter(x=>{const st=sessionStatus(x,now.getTime());return st==='live'||st==='soon'||(st==='upcoming'&&new Date(x.startsAt)-now<864e5)}).slice(0,3).map(x=>({id:'live-'+x._id,title:sessionStatus(x,now.getTime())==='live'?'Buổi học đang diễn ra':'Buổi học trực tuyến sắp tới',body:x.title,time:new Date(x.startsAt).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'numeric',month:'numeric'}),target:'Lớp học trực tuyến',icon:'live'})),...(unreadMsgs>0?[{id:'msg-'+unreadMsgs,title:'Tin nhắn mới',body:`Bạn có ${unreadMsgs} tin nhắn chưa đọc`,time:'Hộp thư của bạn',target:'Tin nhắn',icon:'msg'}]:[]),...(enrollments||[]).slice(0,3).map(e=>({id:'course-'+e._id,title:'Tiến độ khóa học',body:e.course?.title||'Khóa học của bạn',time:`Tiến độ hiện tại: ${e.progress||0}%`,target:'Tiến độ học tập',icon:'course',progress:e.progress||0}))];
const unreadCount=notificationItems.filter(n=>!readNotifications.includes(n.id)).length;
const shownNotifications=notifTab==='unread'?notificationItems.filter(n=>!readNotifications.includes(n.id)):notificationItems;
const markAllNotificationsRead=()=>{const ids=notificationItems.map(n=>n.id);setReadNotifications(prev=>{const next=[...new Set([...prev,...ids])];localStorage.setItem('learnify_read_notifications',JSON.stringify(next));return next})};
const openNotification=n=>{setReadNotifications(prev=>{const next=[...new Set([...prev,n.id])];localStorage.setItem('learnify_read_notifications',JSON.stringify(next));return next});setPage(n.target);setNotificationOpen(false)};
const navAll=[['Tổng quan',LayoutDashboard],['Khóa học của tôi',BookOpen],['Lớp học trực tuyến',Radio],['Bài tập',ClipboardList],['Chứng chỉ',Award],['Tiến độ học tập',ChartNoAxesCombined],['Tin nhắn',MessageCircle],['Lịch học',CalendarDays]];
// Chứng chỉ và Tiến độ học tập chỉ dành cho sinh viên
const nav=isStudent?navAll:navAll.filter(([n])=>n!=='Chứng chỉ'&&n!=='Tiến độ học tập');
// Một mục trong thanh điều hướng: ô icon + chữ + (huy hiệu) + chú thích khi thu gọn
const navBtn=(n,I,onClick,idx=0,extra=null)=><button key={n} style={{'--i':idx}} className={'nav-item '+(page===n?'active':'')} onClick={onClick} aria-current={page===n?'page':undefined}><i className="ni-ico"><I size={18}/></i>{navOpen&&<span>{n}</span>}{extra}{!navOpen&&<em className="ni-tip">{n}</em>}</button>;

if(token&&user?.role==='admin'&&!adminGateToken)return <AdminPinGate user={user} dark={dark} pin={adminPin} setPin={v=>{setAdminPin(v);if(pinError)setPinError('')}} busy={adminGateBusy} error={pinError} onSubmit={unlockAdmin} onLogout={logout}/>;
if(enteringDashboard)return <LoadingScreen dark={dark} name={user?.name} loaded={dashboardLoaded} minDone={transitionMinDone} leaving={ltLeaving}/>;

if(!token)return <LoginScreen loginMode={loginMode} setLoginMode={setLoginMode} form={form} setForm={setForm} busy={busy} onSubmit={login} notice={notice} dark={dark} setDark={setDark}/>;

return <div className="app-shell">
<aside className={`sidebar ${navOpen?'':'collapsed'}`}>
<div className="brand"><span className="brand-icon"><BookOpen/></span>{navOpen&&<span className="brand-text">Learnify<small>Học tập không giới hạn</small></span>}<button className="collapse" onClick={()=>setNavOpen(!navOpen)} aria-label={navOpen?'Thu gọn thanh điều hướng':'Mở rộng thanh điều hướng'} title={navOpen?'Thu gọn':'Mở rộng'}><PanelLeftClose size={17}/></button></div>
<div className="nav-label"><span>KHÔNG GIAN HỌC TẬP</span></div>
{nav.map(([n,I],idx)=>navBtn(n,I,()=>setPage(n),idx,isStudent&&n==='Bài tập'&&todoCount>0?<i className="nav-badge" title={`${todoCount} bài tập cần làm`}>{todoCount>9?'9+':todoCount}</i>:n==='Tin nhắn'&&unreadMsgs>0?<i className="nav-badge" title={`${unreadMsgs} tin nhắn chưa đọc`}>{unreadMsgs>9?'9+':unreadMsgs}</i>:n==='Lớp học trực tuyến'&&liveSessions.some(x=>sessionStatus(x,now.getTime())==='live')?<i className="nav-badge nav-live" title="Có buổi học đang diễn ra">LIVE</i>:null))}
{!isStudent&&<><div className="nav-label"><span>QUẢN TRỊ</span></div>{navBtn('Quản lý khóa học',GraduationCap,()=>setPage('Quản lý khóa học'),nav.length)}</>}
{user?.role==='admin'&&navBtn('Trung tâm quản trị',Users,()=>{setPage('Trung tâm quản trị');setAdminGateToken('');setAdminPin('')},nav.length+1,<em className="ni-tag" title="Cần mã PIN"><Lock size={12}/></em>)}
<div className="sidebar-spacer"/>
{navOpen&&<div className="side-goal">{isStudent?<div className="sg-ring" style={{'--p':avg}}><b>{avg}%</b></div>:<span className="sg-ico"><GraduationCap size={24}/></span>}<div><b>{isStudent?'Mục tiêu học tập':'Không gian giảng dạy'}</b><p>{isStudent?(todoCount?`Còn ${todoCount} bài tập cần làm. Cố lên nào!`:'Bạn đã xử lý hết bài tập. Tuyệt vời!'):`Bạn đang quản lý ${mine.length} khóa học.`}</p></div><button onClick={()=>setPage(isStudent?(todoCount?'Bài tập':'Khóa học của tôi'):'Quản lý khóa học')}>{isStudent?(todoCount?'Làm bài tập ngay':'Khám phá khóa học'):'Quản lý khóa học'} <ArrowUpRight size={14}/></button></div>}
<div className="sb-me"><button className="sb-user" onClick={()=>setPage('Thông tin')} title={navOpen?'Xem hồ sơ':user?.name}><span className="sb-av">{initial(user?.name)}<i/></span>{navOpen&&<span className="sb-who"><b>{user?.name}</b><small>{ROLE_LABEL[user?.role]||user?.role}</small></span>}</button>{navOpen&&<button className="sb-out" onClick={logout} aria-label="Đăng xuất" title="Đăng xuất"><LogOut size={16}/></button>}</div>
</aside>

<main className="main">
<header className="topbar"><div className="crumb"><span>Learnify</span><ChevronRight size={14}/><b>{(PAGE_META[page]||[0,page])[1]||'Tổng quan'}</b></div><div className="searchbox"><Search size={18}/><input ref={searchRef} placeholder="Tìm khóa học, giảng viên…" value={search} onChange={e=>onSearch(e.target.value)}/>{search&&<button type="button" className="icon-btn search-clear" onClick={()=>setSearch('')} aria-label="Xóa tìm kiếm"><X size={14}/></button>}{!search&&<kbd title="Nhấn / để tìm kiếm">/</kbd>}</div>
<div className="top-actions">{isStudent&&todoCount>0&&<button type="button" className="tb-chip" onClick={()=>setPage('Bài tập')} title="Xem bài tập cần làm"><i/><span>{todoCount} bài cần làm</span></button>}<button type="button" className="icon-btn cp-trigger" onClick={()=>setPaletteOpen(true)} aria-label="Mở bảng lệnh (Ctrl+K)" title="Bảng lệnh · Ctrl+K"><Command size={18}/></button><button type="button" className={'theme-switch '+(dark?'is-dark':'')} role="switch" aria-checked={dark} aria-label="Chế độ giao diện tối" title={dark?'Đang bật giao diện tối':'Đang bật giao diện sáng'} onClick={toggleTheme}><span className="ts-track"><Sun className="ts-sun" size={14}/><Moon className="ts-moon" size={14}/><span className="ts-thumb">{dark?<Moon size={14}/>:<Sun size={14}/>}</span></span></button>
<div className="notification-wrap"><button className={'icon-btn notification '+(notificationOpen?'is-open':'')} aria-label={unreadCount?`Thông báo, ${unreadCount} chưa đọc`:'Thông báo'} aria-expanded={notificationOpen} onClick={()=>{setNotificationOpen(v=>!v);setProfileMenuOpen(false)}}>{unreadCount>0?<BellRing className="bell-ring" size={19}/>:<Bell size={19}/>}{unreadCount>0&&<em className="notif-badge">{unreadCount>9?'9+':unreadCount}</em>}</button>
{notificationOpen&&<div className="notification-popover" role="dialog" aria-label="Thông báo">
<div className="np-head"><div className="np-title"><span className="np-title-icon"><Bell size={17}/></span><div><b>Thông báo</b><small>{unreadCount?`${unreadCount} thông báo chưa đọc`:'Bạn đã xem hết thông báo'}</small></div></div><button className="np-readall" onClick={markAllNotificationsRead} disabled={!unreadCount}><CheckCheck size={14}/>Đọc tất cả</button></div>
<div className="np-tabs" role="tablist"><button role="tab" aria-selected={notifTab==='all'} className={notifTab==='all'?'on':''} onClick={()=>setNotifTab('all')}>Tất cả<em>{notificationItems.length}</em></button><button role="tab" aria-selected={notifTab==='unread'} className={notifTab==='unread'?'on':''} onClick={()=>setNotifTab('unread')}>Chưa đọc<em>{unreadCount}</em></button></div>
<div className="notification-list">{shownNotifications.length?shownNotifications.map(n=>{const unread=!readNotifications.includes(n.id);return <button key={n.id} className={'notification-item '+(unread?'unread':'')} onClick={()=>openNotification(n)}><span className={'ico-tile '+(n.icon==='assignment'?'tone-orange':n.icon==='live'?'tone-green':n.icon==='msg'?'tone-purple':'tone-blue')}>{n.icon==='assignment'?<ClipboardList size={18}/>:n.icon==='live'?<Radio size={18}/>:n.icon==='msg'?<MessageCircle size={18}/>:<BookOpen size={18}/>}</span><span className="notification-item-copy"><b>{n.title}</b><span>{n.body}</span>{n.icon==='course'&&<span className="ni-bar"><i style={{width:`${Math.min(100,n.progress||0)}%`}}/></span>}<small><Clock size={11}/>{n.time}</small></span>{unread&&<i className="ni-dot"/>}</button>}):<div className="notification-empty"><span className="ne-ico"><Inbox size={26}/></span><b>{notifTab==='unread'?'Bạn đã đọc hết rồi 🎉':'Chưa có thông báo'}</b><span>{notifTab==='unread'?'Không còn thông báo nào chưa đọc.':'Khi có bài tập hoặc cập nhật khóa học, thông báo sẽ xuất hiện tại đây.'}</span></div>}</div>
<div className="popover-bottom"><button onClick={()=>{setPage('Bài tập');setNotificationOpen(false)}}><ClipboardList size={14}/>Xem bài tập</button><button onClick={()=>{setPage('Tiến độ học tập');setNotificationOpen(false)}}><ChartNoAxesCombined size={14}/>Tiến độ học tập</button></div></div>}</div>
<button className="icon-btn help-trigger" aria-label="Trung tâm trợ giúp" title="Trung tâm trợ giúp" onClick={openHelp}><HelpCircle size={19}/></button>
<div className="profile-menu-wrap" ref={profileMenuRef}><button className={'profile profile-trigger '+(profileMenuOpen?'is-open':'')} aria-expanded={profileMenuOpen} aria-haspopup="menu" onClick={()=>{setProfileMenuOpen(v=>!v);setNotificationOpen(false)}}><span>{initial(user?.name)}<i className="pt-dot"/></span><div><b>{user?.name}</b><small>{ROLE_LABEL[user?.role]||user?.role}</small></div><ChevronRight className="profile-chevron" size={16}/></button>
{profileMenuOpen&&<div className="profile-dropdown" role="menu">
<div className="pd-top"><div className="pd-cover"/><span className="pd-avatar">{initial(user?.name)}<i className="pd-online"/></span></div>
<div className="pd-who"><b>{user?.name||'Tài khoản'}</b><small>{user?.email||''}</small><span className="pd-role"><ShieldCheck size={12}/>{ROLE_LABEL[user?.role]||user?.role}</span></div>
{isStudent&&<div className="pd-stats"><div><b>{enrollments.length}</b><small>Khóa học</small></div><div><b>{avg}%</b><small>Tiến độ TB</small></div><div><b>{pendingCount}</b><small>Chưa nộp</small></div></div>}
<div className="pd-menu">
<button className="pd-item" role="menuitem" onClick={()=>{setPage('Thông tin');setProfileMenuOpen(false)}}><span className="ico-tile tone-blue"><UserIcon size={17}/></span><div><b>Thông tin</b><small>Hồ sơ và mã tài khoản</small></div><ChevronRight size={15}/></button>
<button className="pd-item" role="menuitem" onClick={()=>{setPage('Cài đặt');setProfileMenuOpen(false)}}><span className="ico-tile tone-purple"><Settings size={17}/></span><div><b>Cài đặt</b><small>Giao diện và tùy chọn</small></div><ChevronRight size={15}/></button>
<button className="pd-item" role="menuitem" onClick={openHelp}><span className="ico-tile tone-green"><LifeBuoy size={17}/></span><div><b>Trung tâm trợ giúp</b><small>Câu hỏi thường gặp và liên hệ</small></div><ChevronRight size={15}/></button>
</div>
<div className="pd-theme"><span><Palette size={16}/>Giao diện</span><div className="pd-seg" role="group" aria-label="Chọn giao diện"><button className={!dark?'on':''} onClick={()=>dark&&toggleTheme()}><Sun size={13}/>Sáng</button><button className={dark?'on':''} onClick={()=>!dark&&toggleTheme()}><Moon size={13}/>Tối</button></div></div>
<button className="profile-logout" role="menuitem" onClick={()=>{setProfileMenuOpen(false);logout()}}><LogOut size={16}/>Đăng xuất</button></div>}</div></div></header>

<div className="content">
<LiveClock/>
<div className="page-heading"><div><span className="eyebrow">{(PAGE_META[page]||[page.toUpperCase()])[0]}</span><h1>{page==='Tổng quan'?<>{greeting(now)}, <span className="greet-name">{user?.name?.split(' ').slice(-1)[0]}</span> <span className="wave" aria-hidden="true">👋</span></>:(PAGE_META[page]||[0,page])[1]}</h1><p>{page==='Tổng quan'?dashSub(now,{todo:isStudent?todoCount:0,live:(liveSessions||[]).filter(x=>sessionStatus(x,now.getTime())==='live').length,unread:unreadMsgs||0}):(PAGE_META[page]||[0,0,'Theo dõi và quản lý hoạt động học tập của bạn.'])[2]}</p></div>
<div className="heading-actions">{canCreateCourse&&<button className="primary" onClick={()=>{setForm({});setModal('course')}}><Plus size={17}/> Tạo khóa học</button>}</div></div>

{page==='Tổng quan'&&<><section className="hero-grid"><div className="hero-card"><div className="hero-glow"/><div className="hero-copy"><span className="hero-tag">✦ HÀNH TRÌNH HỌC TẬP CỦA BẠN</span><h2>Từng bước nhỏ hôm nay,<br/><em>thành tựu lớn</em> vào ngày mai.</h2><p>{isStudent?`Bạn đã hoàn thành ${avg}% tiến độ học tập. Tiếp tục phát huy nhé!`:`Bạn đang quản lý ${mine.length} khóa học với ${totalLessons} bài học. Hãy tiếp tục lan tỏa tri thức nhé!`}</p><button onClick={()=>setPage(isStudent?'Khóa học của tôi':'Quản lý khóa học')}>{isStudent?'Tiếp tục học':'Quản lý khóa học'} <ArrowUpRight size={16}/></button></div><div className="hero-orbit"><div className="orbit-ring"><span>✦</span></div><div className="orbit-label">KHÔNG NGỪNG<br/>PHÁT TRIỂN</div></div></div>
<div className="stats-grid">{isStudent?<><Stat icon={BookOpen} label="Khóa học đã ghi danh" value={enrollments.length} color="blue"/><Stat icon={CheckCircle2} label="Đã hoàn thành" value={doneCount} color="green"/><Stat icon={ClipboardList} label="Bài tập được giao" value={assignments.length} color="purple"/><Stat icon={Flame} label="Tiến độ trung bình" value={avg+'%'} color="orange"/></>:<><Stat icon={BookOpen} label="Khóa học đang quản lý" value={mine.length} color="blue"/><Stat icon={Video} label="Tổng số bài học" value={totalLessons} color="green"/><Stat icon={GraduationCap} label="Khóa học toàn hệ thống" value={courses.length} color="purple"/><Stat icon={Users} label="Danh mục" value={new Set(courses.map(c=>c.category).filter(Boolean)).size} color="orange"/></>}</div></section>
{!isStudent&&<TeacherOverview api={api} onGoPending={()=>setPage('Bài tập')} onOpenCourse={id=>{const c=mine.find(x=>x._id===id);if(c){setSelected(c);setPage('Chi tiết khóa học')}}}/>}
<MotivationCard/>
<div className="section-title"><div><span className="eyebrow">KHÓA HỌC CỦA BẠN</span><h2>{isStudent?'Tiếp tục học':'Khóa học bạn quản lý'}</h2></div><button className="text-link" onClick={()=>setPage(isStudent?'Khóa học của tôi':'Quản lý khóa học')}>Xem tất cả khóa học <ArrowUpRight size={15}/></button></div>
<div className="course-grid">{(isStudent?enrollments.map(e=>({...e.course,progress:e.progress})).filter(Boolean):mine).slice(0,3).map(c=><CourseCard key={c._id} c={c} onClick={()=>{setSelected(c);setPage('Chi tiết khóa học')}}/>)}{(isStudent?enrollments.length:mine.length)===0&&<Empty text="Bạn chưa có khóa học nào. Hãy khám phá danh sách khóa học để bắt đầu nhé!"/>}</div>
{isStudent&&<section className="bottom-grid"><div className="panel"><div className="panel-head"><div><span className="eyebrow">VIỆC CẦN LÀM TIẾP THEO</span><h3>Bài tập sắp đến hạn</h3></div><button className="text-link" onClick={()=>setPage('Bài tập')}>Xem tất cả</button></div>{assignments.length?[...assignments].sort((x,y)=>(!!x.submission)-(!!y.submission)||(x.dueDate?new Date(x.dueDate):1e15)-(y.dueDate?new Date(y.dueDate):1e15)).slice(0,4).map(s=><div className="assignment-row" key={s._id}><span className="file-icon"><FileText/></span><div><b>{s.title}</b><small>{s.course?.title}{s.dueDate?' · Hạn: '+new Date(s.dueDate).toLocaleDateString('vi-VN'):''}</small></div>{s.submission?<span className="status-pill success">{s.submission.score!=null?`${s.submission.score}/${s.maxScore||10} điểm`:'Đã nộp'}</span>:<span className={'as-due due-'+dueInfo(s).tone}>{dueInfo(s).label}</span>}</div>):<Empty text="Hiện chưa có bài tập nào cần xử lý."/>}</div>
<div className="panel progress-panel"><div className="panel-head"><div><span className="eyebrow">THÀNH QUẢ CỦA BẠN</span><h3>Tiến độ học tập</h3></div><span className="period">{enrollments.length} khóa học</span></div><div className="progress-visual"><div className="progress-ring" style={{'--progress':avg}}><div><b>{avg}%</b><small>Trung bình</small></div></div><div className="legend"><span><i className="blue-dot"/> Đang thực hiện · {doingCount}</span><span><i className="green-dot"/> Hoàn thành · {doneCount}</span><span><i className="gray-dot"/> Chưa bắt đầu · {notStartedCount}</span></div></div></div></section>}</>}

{(page==='Khóa học của tôi'||page==='Quản lý khóa học')&&<><div className="filter-row"><span>{listForPage.length} khóa học</span><select value={cat} onChange={e=>setCat(e.target.value)}><option value="">Tất cả danh mục</option>{[...new Set(courses.map(c=>c.category).filter(Boolean))].map(x=><option key={x} value={x}>{CATEGORY_LABEL[x]||x}</option>)}</select></div><div className="course-grid">{listForPage.map(c=><CourseCard key={c._id} c={withProgress(c)} onClick={()=>{setSelected(c);setPage('Chi tiết khóa học')}} action={isStudent?(enrolledIds.includes(c._id)?'Đã ghi danh':'Ghi danh'):(isOwner(c)?'Quản lý':undefined)} onAction={()=>isStudent?enroll(c):(setSelected(c),setModal('manage'))}/>)}{!listForPage.length&&<Empty text={search?'Không tìm thấy khóa học phù hợp. Hãy thử từ khóa khác nhé.':'Chưa có khóa học nào.'}/>}</div></>}

{page==='Chi tiết khóa học'&&selected&&<div className="detail-layout"><div className="panel detail-main"><button className="back-link" onClick={()=>setPage('Khóa học của tôi')}>← Quay lại danh sách khóa học</button><span className="category-tag">{CATEGORY_LABEL[selected.category]||selected.category}</span><h2>{selected.title}</h2><p>{selected.description}</p><div className="detail-meta"><span><Users size={16}/> {selected.teacher?.name||'Giảng viên Learnify'}</span><span><BookOpen size={16}/> {selected.lessons?.length||0} bài học</span>{selected.ratingCount>0&&<span><span className="star-ico">★</span> {selected.ratingAvg} ({selected.ratingCount} đánh giá)</span>}</div><h3>Nội dung khóa học</h3>{isStudent&&!enrolledIds.includes(selected._id)&&<div className="as-note warn"><AlertCircle size={16}/>Hãy ghi danh khóa học để xem bài học và theo dõi tiến độ của bạn.</div>}{selected.lessons?.map((l,i)=>{const en=enrollments.find(x=>String(x.course?._id||x.course)===String(selected._id));const done=!!en?.completedLessons?.includes(String(l._id));const joined=isStudent&&enrolledIds.includes(selected._id);const canOpen=isOwner(selected)||joined;const isVid=l.type==='video';return <div className="lesson-row" key={l._id||i}><span className="lesson-number">{String(i+1).padStart(2,'0')}</span><div><b>{l.title}</b><small>{isVid?'Bài học video':(l.file?.name?`Tài liệu đọc · ${l.file.name}`:'Tài liệu đọc')}</small></div>{isVid?<Video size={17}/>:<FileText size={17}/>} {joined&&(done?<span className="lesson-done"><CheckCircle2 size={14}/> Đã hoàn thành</span>:<button className="small-action" onClick={()=>completeLesson(l)}>Đánh dấu hoàn thành</button>)}{canOpen&&<button className="lesson-open" title={isVid?'Xem video':'Đọc tài liệu'} aria-label={isVid?'Xem video':'Đọc tài liệu'} onClick={()=>setViewer(l)}>{isVid?<Play size={16}/>:<BookOpen size={16}/>}</button>}{isOwner(selected)&&<button className="lesson-del" title="Xóa bài học" aria-label="Xóa bài học" onClick={()=>deleteLesson(l)}><Trash2 size={16}/></button>}</div>})}{!selected.lessons?.length&&<Empty text="Khóa học này chưa có bài học nào."/>}<CourseReviews key={selected._id} course={selected} api={api} toast={toast} canReview={isStudent&&enrolledIds.includes(selected._id)} userId={user?._id||user?.id}/></div>
<div className="panel detail-side"><h3>Thông tin khóa học</h3><div className="detail-fact"><span>Trình độ</span><b>{selected.level||'Cơ bản'}</b></div><div className="detail-fact"><span>Giảng viên</span><b>{selected.teacher?.name||'Learnify'}</b></div><div className="detail-fact"><span>Số bài học</span><b>{selected.lessons?.length||0}</b></div>{isStudent?(enrolledIds.includes(selected._id)?<><div className="detail-fact"><span>Tiến độ của bạn</span><b>{progressOf(selected._id)||0}%</b></div><button className="primary full" onClick={()=>{const en=enrollments.find(x=>String(x.course?._id||x.course)===String(selected._id));const l=selected.lessons?.find(x=>!en?.completedLessons?.includes(String(x._id)))||selected.lessons?.[0];if(l)setViewer(l);else toast('Khóa học này chưa có bài học')}}><Play size={15}/> Tiếp tục học</button>{selected.teacher?._id&&<button className="secondary full" onClick={()=>{setChatPeer({_id:selected.teacher._id,name:selected.teacher.name,role:'teacher'});setPage('Tin nhắn')}}><MessageCircle size={15}/> Nhắn tin cho giảng viên</button>}</>:<button className="primary full" onClick={()=>enroll(selected)}>Ghi danh khóa học</button>):isOwner(selected)&&<><button className="primary full" onClick={()=>setModal('lesson')}><Plus size={16}/> Thêm bài học</button><button className="secondary full" onClick={()=>{setForm({});setModal('assignment')}}>Tạo bài tập</button><button className="secondary full" onClick={()=>setModal('roster')}>Danh sách sinh viên</button></>}</div></div>}

{page==='Bài tập'&&(isStudent?<StudentAssignments assignments={assignments} api={api} toast={toast} onDone={load} onGoCourses={()=>setPage('Khóa học của tôi')}/>:<TeacherAssignments courses={mine} api={api} toast={toast} onGoCourses={()=>setPage('Quản lý khóa học')}/>)}

{page==='Trung tâm quản trị'&&<div className="admin-center">{!adminGateToken?<div className="panel admin-gateway-card"><div className="security-icon">🔐</div><span className="eyebrow">KHU VỰC HẠN CHẾ · DÀNH CHO QUẢN TRỊ</span><h2>Xác minh bảo mật</h2><p>Nhập mã PIN 6 chữ số để mở Trung tâm quản trị. Phiên truy cập sẽ tự động hết hạn sau 10 phút.</p><form onSubmit={unlockAdmin}><label>Mã PIN quản trị<input autoFocus inputMode="numeric" type="password" maxLength="6" pattern="[0-9]{6}" placeholder="••••••" value={adminPin} onChange={e=>setAdminPin(e.target.value.replace(/\D/g,'').slice(0,6))} required/></label><button className="primary full" disabled={adminGateBusy||adminPin.length!==6}>{adminGateBusy?'Đang xác minh…':'Mở khóa trung tâm →'}</button></form><small>Chỉ tài khoản có vai trò Quản trị viên mới có thể xác minh.</small></div>:<>
<div className="panel"><div className="panel-head"><div><span className="eyebrow">TRUNG TÂM ĐIỀU KHIỂN</span><h2>Trung tâm quản trị</h2><p>Quản lý tài khoản và giám sát hệ thống Learnify.</p></div><button className="secondary" onClick={lockAdmin}>🔒 Khóa trung tâm</button></div><div className="stats-grid admin-stats"><div className="stat-card"><div><b>{stats.users||0}</b><small>Tổng tài khoản</small></div></div><div className="stat-card"><div><b>{stats.teachers||0}</b><small>Giảng viên</small></div></div><div className="stat-card"><div><b>{stats.courses||0}</b><small>Khóa học</small></div></div><div className="stat-card"><div><b>{stats.enrollments||0}</b><small>Lượt ghi danh</small></div></div></div></div>
<div className="panel"><div className="panel-head"><h3>Quản lý tài khoản</h3><span className="period">{users.length} tài khoản</span></div><div className="table-wrap"><table><thead><tr><th>NGƯỜI DÙNG</th><th>VAI TRÒ</th><th>TRẠNG THÁI</th><th>THAO TÁC</th></tr></thead><tbody>{users.map(u=><tr key={u._id}><td><b>{u.name}</b><small>{u.email}</small></td><td><span className="category-tag">{ROLE_LABEL[u.role]||u.role}{u.isSuperAdmin?' · Super Admin':''}</span></td><td><span className={'status-pill '+(u.isActive?'success':'danger')}>{u.isActive?'Đang hoạt động':'Đã khóa'}</span></td><td><div className="user-actions">{u.isSuperAdmin?<small>Bảo vệ tối cao</small>:<><button className="small-action" onClick={()=>toggleUser(u)}>{u.isActive?'Khóa':'Mở khóa'}</button><button className="small-action danger-action" onClick={()=>deleteUser(u)}><Trash2 size={14}/> Xóa</button></>}</div></td></tr>)}</tbody></table></div></div></>}</div>}

{page==='Người dùng'&&<div className="panel"><div className="panel-head"><h3>Quản lý người dùng</h3><span className="period">{users.length} người dùng</span></div><div className="table-wrap"><table><thead><tr><th>NGƯỜI DÙNG</th><th>VAI TRÒ</th><th>TRẠNG THÁI</th><th>THAO TÁC</th></tr></thead><tbody>{users.map(u=><tr key={u._id}><td><b>{u.name}</b><small>{u.email}</small></td><td><span className="category-tag">{ROLE_LABEL[u.role]||u.role}</span></td><td><span className={'status-pill '+(u.isActive?'success':'danger')}>{u.isActive?'Đang hoạt động':'Đã khóa'}</span></td><td><div className="user-actions"><button className="small-action" onClick={()=>toggleUser(u)}>{u.isActive?'Khóa tài khoản':'Mở khóa'}</button><button className="small-action danger-action" onClick={()=>deleteUser(u)}><Trash2 size={14}/> Xóa</button></div></td></tr>)}</tbody></table></div></div>}

{page==='Tiến độ học tập'&&<ProgressPage enrollments={enrollments} avg={avg} onOpen={c=>{setSelected(c);setPage('Chi tiết khóa học')}} onGoCourses={()=>setPage('Khóa học của tôi')}/>}
{page==='Lịch học'&&<CalendarPanel assignments={[...assignments,...liveSessions.map(x=>({_id:'live-'+x._id,title:'🎥 '+x.title,course:x.course,dueDate:x.startsAt,submission:null,isLive:true}))]}/>}
{page==='Lớp học trực tuyến'&&<LivePage sessions={liveSessions} reload={reloadLive} api={api} toast={toast} user={user} courses={isStudent?[]:mine} isStudent={isStudent} now={now}/>}
{page==='Chứng chỉ'&&<Certificates api={api} enrollments={enrollments} user={user} toast={toast} onGoCourses={()=>setPage('Khóa học của tôi')}/>}
{page==='Tin nhắn'&&<Messages api={api} toast={toast} onUnreadChange={setUnreadMsgs} initialPeer={chatPeer}/>}

{page==='Thông tin'&&<div className="pf">
<section className="panel pf-hero"><div className="pf-cover"><span className="pf-orb a"/><span className="pf-orb b"/></div>
<div className="pf-id"><span className="pf-avatar">{initial(user?.name)}<i/></span><div className="pf-name"><span className="eyebrow">HỒ SƠ CÁ NHÂN</span><h2>{user?.name||'Người dùng Learnify'}<BadgeCheck size={22}/></h2><div className="pf-tags"><span className="pf-chip role"><ShieldCheck size={13}/>{ROLE_LABEL[user?.role]||user?.role}</span><span className="pf-chip ok"><i/>Đang hoạt động</span></div></div><div className="pf-actions"><button className="secondary" onClick={()=>setPage('Cài đặt')}><Settings size={15}/>Cài đặt</button></div></div></section>
<div className="pf-body">
<section className="panel pf-card"><h3>Thông tin tài khoản</h3>
<div className="pf-row"><span className="ico-tile tone-blue"><UserIcon size={18}/></span><div><small>Họ và tên</small><b>{user?.name||'Chưa cập nhật'}</b></div></div>
<div className="pf-row"><span className="ico-tile tone-purple"><Mail size={18}/></span><div><small>Email tài khoản</small><b>{user?.email||'Chưa cập nhật'}</b></div></div>
{user?.phone&&<div className="pf-row"><span className="ico-tile tone-blue"><Phone size={18}/></span><div><small>Số điện thoại</small><b>{user.phone}</b></div></div>}{user?.dateOfBirth&&<div className="pf-row"><span className="ico-tile tone-orange"><CalendarDays size={18}/></span><div><small>Ngày sinh</small><b>{new Date(user.dateOfBirth).toLocaleDateString('vi-VN')}</b></div></div>}<div className="pf-row"><span className="ico-tile tone-green"><ShieldCheck size={18}/></span><div><small>Vai trò</small><b>{ROLE_LABEL[user?.role]||user?.role||'Chưa xác định'}</b></div></div>
<div className="pf-row"><span className="ico-tile tone-orange"><Fingerprint size={18}/></span><div><small>Mã tài khoản</small><b className="mono">{user?._id||user?.id||'Không có dữ liệu'}</b></div>{(user?._id||user?.id)&&<button className={'pf-copy '+(idCopied?'done':'')} onClick={copyAccountId}>{idCopied?<><Check size={13}/>Đã chép</>:<><Copy size={13}/>Sao chép</>}</button>}</div></section>
<section className="panel pf-card"><h3>{isStudent?'Hoạt động học tập':'Hoạt động giảng dạy'}</h3><div className="pf-stats">
{isStudent?<>
<div className="pf-stat"><span className="pf-ring"><svg width="54" height="54" viewBox="0 0 54 54"><circle cx="27" cy="27" r="22" fill="none" stroke="var(--track)" strokeWidth="6"/><circle cx="27" cy="27" r="22" fill="none" stroke="var(--blue)" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${avg*1.3823} 138.23`}/></svg><span>{avg}%</span></span><div><b>Tiến độ trung bình</b><small>Trên {enrollments.length} khóa học đã ghi danh</small></div></div>
<div className="pf-stat"><span className="ico-tile tone-blue"><BookOpen size={18}/></span><div><b>{enrollments.length}</b><small>Khóa học đã ghi danh</small></div></div>
<div className="pf-stat"><span className="ico-tile tone-orange"><ClipboardList size={18}/></span><div><b>{pendingCount}</b><small>Bài tập chờ nộp</small></div></div></>
:<div className="pf-stat"><span className="ico-tile tone-blue"><GraduationCap size={18}/></span><div><b>{mine.length}</b><small>Khóa học đang quản lý</small></div></div>}
</div></section></div></div>}
{page==='Cài đặt'&&<div className="st">
<section className="panel st-card"><div className="st-head"><span className="ico-tile tone-purple"><Palette size={18}/></span><div><h3>Giao diện</h3><p>Chọn chế độ hiển thị dễ chịu với mắt bạn. Learnify sẽ ghi nhớ lựa chọn trên thiết bị này.</p></div></div>
<div className="theme-cards" role="radiogroup" aria-label="Giao diện">
<button role="radio" aria-checked={!dark} className={'theme-card '+(!dark?'on':'')} onClick={()=>dark&&toggleTheme()}><span className="tc-preview light"><i className="p-side"/><span className="p-main"><i className="p-bar"/><span className="p-cards"><i/><i/></span><i className="p-line"/><i className="p-line s"/></span></span><span className="tc-label"><Sun size={15}/>Giao diện sáng<Check className="tc-check"/></span></button>
<button role="radio" aria-checked={dark} className={'theme-card '+(dark?'on':'')} onClick={()=>!dark&&toggleTheme()}><span className="tc-preview dark"><i className="p-side"/><span className="p-main"><i className="p-bar"/><span className="p-cards"><i/><i/></span><i className="p-line"/><i className="p-line s"/></span></span><span className="tc-label"><Moon size={15}/>Giao diện tối<Check className="tc-check"/></span></button>
</div></section>
<section className="panel st-card"><div className="st-head"><span className="ico-tile tone-blue"><UserIcon size={18}/></span><div><h3>Tài khoản và hỗ trợ</h3><p>{user?.name} · {user?.email}</p></div></div>
<div className="st-links">
<button className="pd-item" onClick={()=>setPage('Thông tin')}><span className="ico-tile tone-blue"><UserIcon size={17}/></span><div><b>Thông tin tài khoản</b><small>Xem hồ sơ, vai trò và mã tài khoản</small></div><ChevronRight size={15}/></button>
<button className="pd-item" onClick={openHelp}><span className="ico-tile tone-green"><LifeBuoy size={17}/></span><div><b>Trung tâm trợ giúp</b><small>Câu hỏi thường gặp và liên hệ hỗ trợ</small></div><ChevronRight size={15}/></button>
</div></section></div>}

<footer>© 2026 Learnify <span>Dành cho những tâm hồn ham học hỏi.</span></footer></div></main>

{helpOpen&&<div className="modal-backdrop help-backdrop" onClick={()=>setHelpOpen(false)}><div className="modal help-modal" role="dialog" aria-modal="true" aria-labelledby="help-title" onClick={e=>e.stopPropagation()}>
<div className="hc-hero"><button className="modal-close hc-close" onClick={()=>setHelpOpen(false)} aria-label="Đóng"><X size={18}/></button><span className="hc-badge"><LifeBuoy size={13}/>LEARNIFY SUPPORT</span><h2 id="help-title">Chúng tôi có thể giúp gì cho bạn?</h2><p className="help-intro">Tìm câu trả lời nhanh trong các câu hỏi thường gặp hoặc liên hệ đội ngũ hỗ trợ khi bạn cần.</p>
<label className="hc-search"><Search size={18}/><input autoFocus={window.innerWidth>640} value={helpQuery} onChange={e=>{setHelpQuery(e.target.value);setFaqOpen(0)}} placeholder="Thử gõ: nộp bài, ghi danh, giao diện tối…" aria-label="Tìm trong trung tâm trợ giúp"/>{helpQuery&&<button type="button" className="hc-clear" onClick={()=>setHelpQuery('')} aria-label="Xóa tìm kiếm"><X size={14}/></button>}</label></div>
<div className="hc-body">
{!helpQuery.trim()&&<><div className="hc-label">CHỦ ĐỀ PHỔ BIẾN</div><div className="hc-topics">{HELP_TOPICS.map(t=><button key={t.title} className="hc-topic" onClick={()=>{setHelpOpen(false);setPage(t.page)}}><span className={'ico-tile tone-'+t.tone}><t.icon size={18}/></span><div><b>{t.title}</b><small>{t.desc}</small></div></button>)}</div></>}
<div className="hc-label">CÂU HỎI THƯỜNG GẶP{helpQuery.trim()&&` · ${faqList.length} KẾT QUẢ`}</div>
<div className="hc-faq">{faqList.length?faqList.map((f,i)=><div key={f.q} className={'hc-q '+(faqOpen===i?'open':'')}><button aria-expanded={faqOpen===i} onClick={()=>setFaqOpen(faqOpen===i?-1:i)}><span>{f.q}</span><ChevronDown size={17}/></button><div className="hc-a"><div><p>{f.a}</p></div></div></div>):<div className="hc-empty"><span className="ne-ico"><Search size={22}/></span><b>Không tìm thấy kết quả</b><span>Thử từ khóa khác hoặc gửi email cho chúng tôi bên dưới.</span></div>}</div>
<div className="help-contact"><div className="help-contact-l"><span className="ico-tile tone-blue"><Mail size={18}/></span><div><b>Vẫn cần hỗ trợ?</b><small>support@learnify.vn</small></div></div><a href="mailto:support@learnify.vn?subject=Ho%20tro%20Learnify"><Send size={14}/>Liên hệ hỗ trợ</a></div>
<div className="help-note">Lưu ý: địa chỉ email trên chỉ mang tính minh họa trong phiên bản thử nghiệm.</div></div></div></div>}

{modal&&<div className="modal-backdrop" onClick={()=>setModal('')}><div className="modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setModal('')}><X/></button>
{modal==='course'&&<><span className="eyebrow">KHÓA HỌC MỚI</span><h2>Tạo khóa học mới</h2><form onSubmit={createCourse}><Field label="Tên khóa học" name="title" form={form} set={setForm} required/><Field label="Mô tả" name="description" form={form} set={setForm}/><label>Danh mục<select required value={form.category||''} onChange={e=>setForm({...form,category:e.target.value})}><option value="" disabled>Chọn danh mục khóa học</option><option value="Development">Lập trình</option><option value="Data">Dữ liệu</option><option value="Design">Thiết kế</option></select></label><label>Trình độ<select onChange={e=>setForm({...form,level:e.target.value})}><option>Cơ bản</option><option>Trung cấp</option><option>Nâng cao</option></select></label><button className="primary full">Tạo khóa học</button></form></>}
{modal==='lesson'&&<><span className="eyebrow">NỘI DUNG KHÓA HỌC</span><h2>Thêm bài học</h2><form onSubmit={submitLesson}><Field label="Tên bài học" name="title" form={form} set={setForm} required/><label>Loại bài học<select value={form.type||'reading'} onChange={e=>{setLessonFile(null);setForm({...form,type:e.target.value})}}><option value="reading">Tài liệu đọc (tải file lên)</option><option value="video">Liên kết video</option></select></label>{(form.type||'reading')==='video'?<><Field label="Liên kết video (YouTube, Vimeo hoặc link .mp4)" name="url" form={form} set={setForm} required/><p className="lesson-hint">Chỉ cần dán liên kết, video sẽ hiển thị ngay để bạn xem với đầy đủ chế độ như trên YouTube.</p></>:<LessonDropzone file={lessonFile} onFile={setLessonFile}/>}<button className="primary full" disabled={uploading}>{uploading?'Đang tải lên…':'Lưu bài học'}</button></form></>}
{modal==='assignment'&&<><span className="eyebrow">BÀI TẬP MỚI</span><h2>Tạo bài tập</h2><form onSubmit={createAssignment}><Field label="Tên bài tập" name="title" form={form} set={setForm} required/><Field label="Mô tả" name="description" form={form} set={setForm}/><Field label="Hạn nộp" name="dueDate" type="date" form={form} set={setForm} required/><Field label="Điểm tối đa" name="maxScore" type="number" form={form} set={setForm} required/><button className="primary full">Giao bài tập</button></form></>}
{modal==='roster'&&<Roster course={selected} api={api}/>}
{modal==='manage'&&<><h2>{selected?.title}</h2><p>Quản lý nội dung khóa học và danh sách học viên.</p><button className="primary full" onClick={()=>{setModal('');setPage('Chi tiết khóa học')}}>Mở không gian khóa học</button><button className="secondary full" onClick={async()=>{if(confirm('Bạn có chắc muốn xóa khóa học này?\nThao tác này không thể hoàn tác.')){try{await api('/courses/'+selected._id,{method:'DELETE'});setModal('');load();toast('Đã xóa khóa học')}catch(e){toast(e.message)}}}}>Xóa khóa học</button></>}
</div></div>}
{viewer&&selected&&<LessonViewer key={viewer._id} course={selected} lesson={viewer} token={token} onClose={()=>setViewer(null)} canComplete={isStudent&&enrolledIds.includes(selected._id)} done={enrollments.some(x=>String(x.course?._id||x.course)===String(selected._id)&&x.completedLessons?.includes(String(viewer._id)))} onComplete={()=>completeLesson(viewer)}/>}
{paletteOpen&&<CommandPalette onClose={()=>setPaletteOpen(false)} items={[
...nav.map(([n,I])=>({id:'p-'+n,group:'Đi tới trang',label:n,hint:(PAGE_META[n]||[])[2],icon:I,run:()=>setPage(n)})),
...(!isStudent?[{id:'p-qlkh',group:'Đi tới trang',label:'Quản lý khóa học',hint:(PAGE_META['Quản lý khóa học']||[])[2],icon:GraduationCap,run:()=>setPage('Quản lý khóa học')}]:[]),
{id:'p-tt',group:'Đi tới trang',label:'Thông tin tài khoản',hint:'Hồ sơ và mã tài khoản',icon:UserIcon,run:()=>setPage('Thông tin')},
{id:'p-cd',group:'Đi tới trang',label:'Cài đặt',hint:'Giao diện và tùy chọn',icon:Settings,run:()=>setPage('Cài đặt')},
...courses.slice(0,40).map(c=>({id:'c-'+c._id,group:'Khóa học',label:c.title,hint:`${CATEGORY_LABEL[c.category]||c.category||'Chung'} · ${c.teacher?.name||'Learnify'}`,icon:BookOpen,run:()=>{setSelected(c);setPage('Chi tiết khóa học')}})),
{id:'a-theme',group:'Hành động',label:dark?'Chuyển sang giao diện sáng':'Chuyển sang giao diện tối',hint:'Đổi chế độ hiển thị',icon:dark?Sun:Moon,run:toggleTheme},
{id:'a-help',group:'Hành động',label:'Mở trung tâm trợ giúp',hint:'Câu hỏi thường gặp và liên hệ',icon:LifeBuoy,run:openHelp},
...(!isStudent?[{id:'a-new',group:'Hành động',label:'Tạo khóa học mới',hint:'Thêm khóa học vào hệ thống',icon:Plus,run:()=>{setPage('Quản lý khóa học');setForm({});setModal('course')}}]:[]),
{id:'a-out',group:'Hành động',label:'Đăng xuất',hint:'Kết thúc phiên đăng nhập',icon:LogOut,run:logout}]}/>}
{notice&&<div className="toast">{notice}</div>}
</div>}

function Stat({icon:Icon,label,value,color}){return <div className="stat-card"><span className={'stat-icon '+color}><Icon size={19}/></span><div><small>{label}</small><b>{value}</b></div><ArrowUpRight className="stat-arrow" size={15}/></div>}

// Đồng hồ dạng chữ, nằm phía trên lời chào: "Thứ bảy, ngày 22 tháng 11 năm 2026, 19:45:08" (không lặp buổi vì lời chào đã có).
// Tách riêng để chỉ component này re-render mỗi giây, không kéo cả App theo.
function LiveClock(){
 const[now,setNow]=useState(()=>new Date());
 useEffect(()=>{let t;const next=()=>1000-(Date.now()%1000)+8;const tick=()=>{setNow(new Date());t=setTimeout(tick,next())};t=setTimeout(tick,next());return()=>clearTimeout(t)},[]);
 const p=n=>String(n).padStart(2,'0');const h=now.getHours(),m=now.getMinutes(),sec=now.getSeconds();
  const wd=['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'][now.getDay()];
 return <div className="ck-line" role="timer" aria-label={`Bây giờ là ${p(h)} giờ ${p(m)} phút`}><i className="ck-dot"/><span><b>{wd}</b>, ngày {now.getDate()} tháng {now.getMonth()+1} năm {now.getFullYear()}, <strong>{p(h)}:{p(m)}</strong><small>:{p(sec)}</small></span></div>
}

function CourseCard({c,onClick,action,onAction}){
const label=CATEGORY_LABEL[c.category]||c.category;
const cover=label==='Lập trình'?'cover-code':label==='Dữ liệu'?'cover-data':'cover-design';
return <article className="course-card"><div className={'course-cover '+cover}><span>{label||'LEARNIFY'}</span><div className="cover-shape">{label==='Lập trình'?'〈/〉':label==='Dữ liệu'?'◉':'✳'}</div><button onClick={onClick} className="cover-play" aria-label="Xem khóa học"><Play size={17} fill="currentColor"/></button></div><div className="course-info"><div className="course-topline"><span className="category-tag">{label||'Chung'}</span><span className="muted">{c.ratingCount>0&&<><span className="star-ico">★</span> {c.ratingAvg} · </>}<Clock size={13}/> {c.lessons?.length||0} bài học</span></div><h3 onClick={onClick}>{c.title}</h3><p>{c.description}</p><div className="course-progress"><div><span>{c.teacher?.name||'Giảng viên Learnify'}</span>{c.progress!=null&&<b>{c.progress}%</b>}</div>{c.progress!=null&&<div className="bar"><i style={{width:c.progress+'%'}}/></div>}</div><div className="course-actions"><button className="secondary" onClick={onClick}>Xem khóa học <ArrowUpRight size={14}/></button>{action&&<button className="primary" onClick={onAction}>{action}</button>}</div></div></article>}

function Empty({text}){return <div className="empty-state"><span><BookMarked size={28}/></span><p>{text}</p></div>}
function Field({label,name,form,set,type='text',required}){return <label>{label}<input type={type} required={required} value={form[name]||''} onChange={e=>set({...form,[name]:e.target.value})}/></label>}

function CalendarPanel({assignments=[]}){
 const [date,setDate]=useState(()=>new Date());
 const [today,setToday]=useState(()=>new Date());
 useEffect(()=>{const timer=setInterval(()=>setToday(new Date()),60000);return()=>clearInterval(timer)},[]);
 const month=date.toLocaleDateString('vi-VN',{month:'long',year:'numeric'});
 const start=new Date(date.getFullYear(),date.getMonth(),1).getDay();
 const count=new Date(date.getFullYear(),date.getMonth()+1,0).getDate();
 const isToday=day=>day===today.getDate()&&date.getMonth()===today.getMonth()&&date.getFullYear()===today.getFullYear();
 const changeMonth=amount=>setDate(new Date(date.getFullYear(),date.getMonth()+amount,1));
 // Bài tập có hạn nộp trong tháng đang xem, nhóm theo ngày
 const due={};assignments.forEach(a=>{if(!a.dueDate)return;const d=new Date(a.dueDate);if(d.getMonth()===date.getMonth()&&d.getFullYear()===date.getFullYear())(due[d.getDate()]=due[d.getDate()]||[]).push(a)});
 const days=Object.keys(due).map(Number).sort((x,y)=>x-y);const picked=due[date.getDate()];
 return <div className="cal-wrap"><div className="panel calendar-panel">
  <div className="calendar-heading">
   <button type="button" className="icon-btn calendar-prev" aria-label="Tháng trước" onClick={()=>changeMonth(-1)}><ChevronLeft size={19}/></button>
   <h3>{month}</h3>
   <button type="button" className="icon-btn calendar-next" aria-label="Tháng sau" onClick={()=>changeMonth(1)}><ChevronRight size={19}/></button>
  </div>
  <div className="calendar-grid">
   {['CN','T2','T3','T4','T5','T6','T7'].map(d=><b key={d}>{d}</b>)}
   {Array.from({length:start},(_,i)=><span key={'blank-'+i}/>)}
   {Array.from({length:count},(_,i)=>{const day=i+1;return <button type="button" key={day} className={(isToday(day)?'today ':'')+(day===date.getDate()?'picked ':'')+(due[day]?'has-due':'')} aria-current={isToday(day)?'date':undefined} title={due[day]?`${due[day].length} mục trong lịch`:undefined} onClick={()=>setDate(new Date(date.getFullYear(),date.getMonth(),day))}>{day}</button>})}
  </div>
  <div className="calendar-footer"><span>Hôm nay: {today.toLocaleDateString('vi-VN')}</span><button type="button" className="text-link" onClick={()=>setDate(new Date())}>Về hôm nay</button></div>
 </div>
 <div className="panel cal-side"><span className="eyebrow">BÀI TẬP & BUỔI HỌC</span><h3>{picked?`Ngày ${date.getDate()}/${date.getMonth()+1}`:`Tháng ${date.getMonth()+1}`}</h3>
  {(picked?[[date.getDate(),picked]]:days.map(d=>[d,due[d]])).map(([d,list])=>list.map(a=><div className="cal-item" key={a._id}><span className="cal-day"><b>{d}</b><small>Th{date.getMonth()+1}</small></span><div><b>{a.title}</b><small>{a.course?.title}{a.submission?' · Đã nộp':''}</small></div></div>))}
  {!days.length&&<p className="cal-none">Không có bài tập hoặc buổi học nào trong tháng này.</p>}
  {picked===undefined&&days.length>0&&<p className="cal-none">Bấm vào ngày có chấm để xem riêng từng ngày.</p>}
 </div></div>
}

function Roster({course,api}){const[data,setData]=useState([]);useEffect(()=>{api(`/courses/${course._id}/roster`).then(setData).catch(()=>{})},[]);return <><h2>Sinh viên đã ghi danh</h2>{data.length?data.map(e=><div className="assignment-row" key={e._id}><Users/><div><b>{e.student?.name}</b><small>{e.student?.email}</small></div><span>{e.progress}%</span></div>):<Empty text="Chưa có sinh viên nào ghi danh."/>}</>}

function MotivationCard(){const day=Math.floor((Date.now()-new Date().getTimezoneOffset()*60000)/864e5);const[i,setI]=useState(day%QUOTES.length);const next=()=>setI(v=>{let n;do{n=Math.floor(Math.random()*QUOTES.length)}while(n===v&&QUOTES.length>1);return n});const[q,by]=QUOTES[i];return <section className="motivation-grid"><div className="quote-card" key={i}><span className="quote-mark">“</span><span className="eyebrow">ĐỘNG LỰC HÔM NAY</span><blockquote>{q}</blockquote><div className="quote-foot"><small>— {by}</small><button className="quote-next" onClick={next}>Câu khác ↻</button></div></div><NotesCard/></section>}
