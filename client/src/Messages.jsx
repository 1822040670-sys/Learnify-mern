import React,{useCallback,useEffect,useRef,useState}from'react';
import{Send,Search,MessageCircle,Plus,ArrowLeft,X,Users}from'lucide-react';

// ===== Tin nhắn trực tiếp (v12) =====
// Nhắn tin 1-1 giữa những người cùng khóa học. Dùng polling nhẹ (4 giây/lần khi đang mở cuộc trò chuyện).
const ROLE={admin:'Quản trị viên',teacher:'Giảng viên',student:'Sinh viên'};
const norm=s=>(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
const initialOf=n=>(String(n||'?').trim().split(/\s+/).slice(-1)[0]||'?')[0].toUpperCase();
const sameDay=(a,b)=>a.toDateString()===b.toDateString();
const p2=n=>String(n).padStart(2,'0');
function shortTime(iso){const d=new Date(iso),n=new Date();if(sameDay(d,n))return`${p2(d.getHours())}:${p2(d.getMinutes())}`;const y=new Date(n);y.setDate(n.getDate()-1);if(sameDay(d,y))return'Hôm qua';return`${p2(d.getDate())}/${p2(d.getMonth()+1)}`}
function dayLabel(iso){const d=new Date(iso),n=new Date();if(sameDay(d,n))return'Hôm nay';const y=new Date(n);y.setDate(n.getDate()-1);if(sameDay(d,y))return'Hôm qua';return d.toLocaleDateString('vi-VN',{weekday:'long',day:'numeric',month:'numeric'})}

function Avatar({name,size=40}){return <span className="msg-av" style={{width:size,height:size,fontSize:size*.4}}>{initialOf(name)}</span>}

export default function Messages({api,toast,onUnreadChange,initialPeer}){
 const apiRef=useRef(api);apiRef.current=api;
 const[threads,setThreads]=useState(null);const[contacts,setContacts]=useState(null);const[peer,setPeer]=useState(null);
 const[msgs,setMsgs]=useState([]);const[loading,setLoading]=useState(false);const[text,setText]=useState('');const[sending,setSending]=useState(false);
 const[q,setQ]=useState('');const[newOpen,setNewOpen]=useState(false);
 const listRef=useRef(null),lastAt=useRef(null),peerId=useRef(null),stick=useRef(true),taRef=useRef(null);

 const refreshUnread=useCallback(()=>{apiRef.current('/messages/unread-count').then(d=>onUnreadChange?.(d.count)).catch(()=>{})},[]);
 const loadThreads=useCallback(async()=>{try{setThreads(await apiRef.current('/messages/threads'))}catch{setThreads(t=>t||[])}},[]);
 const scrollDown=(force)=>requestAnimationFrame(()=>{const el=listRef.current;if(el&&(force||stick.current))el.scrollTop=el.scrollHeight});

 const openChat=useCallback(async p=>{
  if(!p?._id)return;
  setPeer(p);peerId.current=p._id;setMsgs([]);lastAt.current=null;setLoading(true);setNewOpen(false);setQ('');stick.current=true;
  try{const d=await apiRef.current('/messages/with/'+p._id);if(peerId.current!==p._id)return;setPeer(d.person);setMsgs(d.messages);lastAt.current=d.messages.at(-1)?.at||null;scrollDown(true);loadThreads();refreshUnread()}
  catch(e){toast(e.message);if(peerId.current===p._id){setPeer(null);peerId.current=null}}
  finally{setLoading(false)}
 },[]);

 useEffect(()=>{loadThreads();refreshUnread();const t=setInterval(()=>{if(!document.hidden)loadThreads()},10000);return()=>clearInterval(t)},[]);
 useEffect(()=>{if(initialPeer?._id)openChat(initialPeer)},[initialPeer?._id]);
 useEffect(()=>{if(newOpen&&contacts===null)apiRef.current('/messages/contacts').then(setContacts).catch(e=>{setContacts([]);toast(e.message)})},[newOpen]);

 // Cập nhật tin mới của cuộc trò chuyện đang mở
 useEffect(()=>{
  if(!peer?._id)return;const id=peer._id;
  const t=setInterval(async()=>{
   if(document.hidden)return;
   try{const qs=lastAt.current?'?after='+encodeURIComponent(lastAt.current):'';const d=await apiRef.current(`/messages/with/${id}${qs}`);
    if(peerId.current!==id||!d.messages.length)return;
    setMsgs(m=>{const seen=new Set(m.map(x=>x._id));const add=d.messages.filter(x=>!seen.has(x._id));return add.length?[...m,...add]:m});
    lastAt.current=d.messages.at(-1).at;scrollDown();loadThreads();refreshUnread()}catch{}
  },4000);
  return()=>clearInterval(t);
 },[peer?._id]);

 const send=async e=>{
  e?.preventDefault();const body=text.trim();if(!body||sending||!peer)return;
  setSending(true);
  try{const m=await apiRef.current('/messages/with/'+peer._id,{method:'POST',body:JSON.stringify({text:body})});
   setMsgs(x=>x.some(y=>y._id===m._id)?x:[...x,m]);lastAt.current=m.at;setText('');stick.current=true;scrollDown(true);loadThreads();taRef.current?.focus()}
  catch(err){toast(err.message)}finally{setSending(false)}
 };
 const onKey=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send()}};
 const onScroll=()=>{const el=listRef.current;if(el)stick.current=el.scrollHeight-el.scrollTop-el.clientHeight<80};
 useEffect(()=>{const el=taRef.current;if(!el)return;el.style.height='auto';el.style.height=Math.min(el.scrollHeight,120)+'px'},[text]);

 const kw=norm(q.trim());
 const shownThreads=(threads||[]).filter(t=>!kw||norm(t.person.name).includes(kw));
 const shownContacts=(contacts||[]).filter(c=>!kw||norm(c.name).includes(kw));
 const back=()=>{setPeer(null);peerId.current=null;loadThreads()};

 return <div className={'msg '+(peer?'has-peer':'')}>
  <aside className="msg-side panel">
   <div className="msg-side-head"><h3>{newOpen?'Tin nhắn mới':'Cuộc trò chuyện'}</h3>
    {newOpen?<button className="msg-iconbtn" onClick={()=>{setNewOpen(false);setQ('')}} aria-label="Đóng"><X size={16}/></button>:<button className="primary msg-new" onClick={()=>{setNewOpen(true);setQ('')}}><Plus size={15}/> Mới</button>}</div>
   <label className="msg-search"><Search size={15}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder={newOpen?'Tìm người để nhắn tin…':'Tìm cuộc trò chuyện…'} aria-label="Tìm kiếm"/></label>
   <div className="msg-threads">
    {newOpen?(contacts===null?<div className="msg-note">Đang tải danh bạ…</div>:shownContacts.length?shownContacts.map(c=><button key={c._id} className="msg-thread" onClick={()=>openChat(c)}><Avatar name={c.name}/><span className="msg-t-copy"><b>{c.name}</b><small>{ROLE[c.role]||c.role}</small></span></button>):<div className="msg-note"><Users size={20}/><b>{contacts.length?'Không tìm thấy ai':'Chưa có ai để nhắn tin'}</b><span>{contacts.length?'Thử một tên khác nhé.':'Bạn có thể nhắn tin với giảng viên và bạn học sau khi cùng ghi danh một khóa học.'}</span></div>)
    :threads===null?<div className="msg-note">Đang tải…</div>
    :shownThreads.length?shownThreads.map(t=><button key={t.person._id} className={'msg-thread '+(peer?._id===t.person._id?'active ':'')+(t.unread?'unread':'')} onClick={()=>openChat(t.person)}><Avatar name={t.person.name}/><span className="msg-t-copy"><b>{t.person.name}</b><small>{t.last.mine?'Bạn: ':''}{t.last.text}</small></span><span className="msg-t-meta"><em>{shortTime(t.last.at)}</em>{t.unread>0&&<i>{t.unread>9?'9+':t.unread}</i>}</span></button>)
    :<div className="msg-note"><MessageCircle size={22}/><b>{kw?'Không tìm thấy':'Chưa có cuộc trò chuyện'}</b><span>{kw?'Thử một tên khác nhé.':'Bấm "Mới" để bắt đầu nhắn tin với giảng viên hoặc bạn học.'}</span></div>}
   </div>
  </aside>
  <section className="msg-main panel">
   {!peer?<div className="msg-empty"><span><MessageCircle size={30}/></span><h3>Chọn một cuộc trò chuyện</h3><p>Trao đổi nhanh với giảng viên và bạn cùng khóa học. Tin nhắn mới sẽ tự động xuất hiện.</p><button className="primary" onClick={()=>setNewOpen(true)}><Plus size={15}/> Bắt đầu cuộc trò chuyện</button></div>
   :<>
    <div className="msg-head"><button className="msg-iconbtn msg-back" onClick={back} aria-label="Quay lại"><ArrowLeft size={18}/></button><Avatar name={peer.name} size={42}/><div><b>{peer.name}</b><small>{ROLE[peer.role]||peer.role}</small></div></div>
    <div className="msg-list" ref={listRef} onScroll={onScroll}>
     {loading&&<div className="msg-note">Đang tải tin nhắn…</div>}
     {!loading&&!msgs.length&&<div className="msg-note"><b>Chưa có tin nhắn nào</b><span>Hãy gửi lời chào đầu tiên tới {peer.name} 👋</span></div>}
     {msgs.map((m,i)=>{const prev=msgs[i-1];const newDay=!prev||!sameDay(new Date(prev.at),new Date(m.at));const grouped=prev&&!newDay&&prev.mine===m.mine;
      return <React.Fragment key={m._id}>{newDay&&<div className="msg-day"><span>{dayLabel(m.at)}</span></div>}<div className={'msg-row '+(m.mine?'mine':'theirs')+(grouped?' grouped':'')}><div className="msg-bubble"><p>{m.text}</p><time dateTime={m.at}>{shortTime(m.at).includes(':')?shortTime(m.at):new Date(m.at).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'})}</time></div></div></React.Fragment>})}
    </div>
    <form className="msg-compose" onSubmit={send}><textarea ref={taRef} rows={1} value={text} maxLength={2000} onChange={e=>setText(e.target.value)} onKeyDown={onKey} placeholder={`Nhắn tin cho ${peer.name}…`} aria-label="Nội dung tin nhắn"/><button className="primary msg-send" disabled={!text.trim()||sending} aria-label="Gửi"><Send size={17}/></button></form>
    <div className="msg-hint">Enter để gửi · Shift + Enter để xuống dòng</div>
   </>}
  </section>
 </div>}
