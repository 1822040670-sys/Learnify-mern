import React,{useEffect,useMemo,useRef,useState}from'react';
import{Plus,Pin,Trash2,Check,StickyNote,Target,X}from'lucide-react';

// ============================================================
//  GHI CHÚ CỦA TÔI — nhiều ghi chú, ghim, đánh dấu xong, đổi màu
//  Lưu ngay trên trình duyệt (localStorage), không cần máy chủ.
// ============================================================
const KEY='learnify_notes_v2',MAX_LEN=200,MAX_NOTES=60;
const COLORS=[['blue','Xanh dương'],['green','Xanh lá'],['orange','Cam'],['purple','Tím']];
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const load=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(Array.isArray(v))return v;
 // Chuyển ghi chú cũ (một đoạn văn) sang danh sách mới
 const old=(localStorage.getItem('learnify_note')||'').trim();return old?[{id:uid(),text:old.slice(0,MAX_LEN),color:'blue',pinned:false,done:false,ts:Date.now()}]:[]}catch{return[]}};
const when=ts=>{const d=new Date(ts),t=new Date();const same=(a,b)=>a.toDateString()===b.toDateString();const y=new Date(t);y.setDate(t.getDate()-1);
 return same(d,t)?'Hôm nay':same(d,y)?'Hôm qua':d.toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit'})};

export default function NotesCard(){
 const[notes,setNotes]=useState(load);const[text,setText]=useState('');const[color,setColor]=useState('blue');const[edit,setEdit]=useState(null);const[draft,setDraft]=useState('');const taRef=useRef(null);
 useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(notes))}catch{}},[notes]);
 const add=()=>{const t=text.trim();if(!t||notes.length>=MAX_NOTES)return;setNotes(n=>[{id:uid(),text:t,color,pinned:false,done:false,ts:Date.now()},...n]);setText('');taRef.current?.focus()};
 const patch=(id,p)=>setNotes(n=>n.map(x=>x.id===id?{...x,...p}:x));
 const remove=id=>setNotes(n=>n.filter(x=>x.id!==id));
 const saveEdit=()=>{const t=draft.trim();if(t)patch(edit,{text:t.slice(0,MAX_LEN)});setEdit(null)};
 const sorted=useMemo(()=>[...notes].sort((a,b)=>(b.pinned-a.pinned)||(a.done-b.done)||(b.ts-a.ts)),[notes]);
 const doneN=notes.filter(n=>n.done).length,pct=notes.length?Math.round(doneN/notes.length*100):0;
 return <div className="note-card nt">
  <div className="nt-head"><div><span className="eyebrow">GHI CHÚ CỦA TÔI</span><h3>Mục tiêu và việc cần nhớ</h3></div>
   {notes.length>0&&<span className="nt-count" title="Số việc đã hoàn thành"><Target size={13}/>{doneN}/{notes.length}</span>}</div>
  {notes.length>0&&<div className="nt-progress" aria-hidden="true"><i style={{width:pct+'%'}}/></div>}
  <div className={'nt-compose c-'+color}>
   <textarea ref={taRef} rows={2} maxLength={MAX_LEN} value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();add()}}} placeholder="Hôm nay mình sẽ hoàn thành điều gì? Nhấn Enter để thêm…" aria-label="Ghi chú mới"/>
   <div className="nt-compose-foot">
    <div className="nt-colors" role="radiogroup" aria-label="Màu ghi chú">{COLORS.map(([c,l])=><button key={c} type="button" role="radio" aria-checked={color===c} aria-label={l} title={l} className={`dot c-${c} ${color===c?'on':''}`} onClick={()=>setColor(c)}/>)}</div>
    <span className="nt-chars">{text.length}/{MAX_LEN}</span>
    <button className="primary" onClick={add} disabled={!text.trim()||notes.length>=MAX_NOTES}><Plus size={14}/>Thêm</button>
   </div>
  </div>
  {sorted.length?<ul className="nt-list">{sorted.map(n=><li key={n.id} className={`nt-item c-${n.color} ${n.done?'done':''} ${n.pinned?'pinned':''}`}>
   <button className="nt-check" onClick={()=>patch(n.id,{done:!n.done})} aria-label={n.done?'Bỏ đánh dấu xong':'Đánh dấu đã xong'} aria-pressed={n.done}>{n.done&&<Check size={13} strokeWidth={3}/>}</button>
   <div className="nt-body">{edit===n.id
    ?<input autoFocus className="nt-edit" maxLength={MAX_LEN} value={draft} onChange={e=>setDraft(e.target.value)} onBlur={saveEdit} onKeyDown={e=>{if(e.key==='Enter')saveEdit();if(e.key==='Escape')setEdit(null)}}/>
    :<span className="nt-text" onDoubleClick={()=>{setEdit(n.id);setDraft(n.text)}} title="Nhấp đúp để sửa">{n.text}</span>}
    <small>{n.pinned&&'📌 '}{when(n.ts)}</small></div>
   <div className="nt-acts"><button onClick={()=>patch(n.id,{pinned:!n.pinned})} aria-label={n.pinned?'Bỏ ghim':'Ghim lên đầu'} title={n.pinned?'Bỏ ghim':'Ghim lên đầu'} className={n.pinned?'on':''}><Pin size={14}/></button><button onClick={()=>remove(n.id)} aria-label="Xóa ghi chú" title="Xóa"><Trash2 size={14}/></button></div>
  </li>)}</ul>
  :<div className="nt-empty"><span><StickyNote size={24}/></span><b>Chưa có ghi chú nào</b><p>Viết ra mục tiêu hôm nay, bạn sẽ dễ hoàn thành hơn đấy.</p></div>}
  {doneN>0&&<button className="nt-clear" onClick={()=>setNotes(n=>n.filter(x=>!x.done))}><X size={13}/>Xóa {doneN} mục đã xong</button>}
 </div>}
