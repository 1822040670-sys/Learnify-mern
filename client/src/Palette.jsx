import React,{useEffect,useMemo,useRef,useState}from'react';
import{Search,CornerDownLeft}from'lucide-react';

// ===== Bảng lệnh Ctrl/⌘ + K (v12): nhảy nhanh tới trang, khóa học, hành động =====
const norm=s=>(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();

export default function CommandPalette({items,onClose}){
 const[q,setQ]=useState('');const[idx,setIdx]=useState(0);const inputRef=useRef(null);const listRef=useRef(null);
 useEffect(()=>{inputRef.current?.focus();const prev=document.activeElement;return()=>{try{prev?.focus?.()}catch{}}},[]);
 const results=useMemo(()=>{const k=norm(q.trim());if(!k)return items.slice(0,40);
  const words=k.split(/\s+/);return items.map(it=>{const hay=norm(it.label+' '+(it.hint||'')+' '+(it.group||''));const lab=norm(it.label);if(!words.every(w=>hay.includes(w)))return null;return{it,score:(lab.startsWith(k)?0:lab.includes(k)?1:2)}}).filter(Boolean).sort((a,b)=>a.score-b.score).map(x=>x.it).slice(0,40)},[q,items]);
 useEffect(()=>setIdx(0),[q]);
 useEffect(()=>{listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({block:'nearest'})},[idx]);
 const run=it=>{if(!it)return;onClose();setTimeout(()=>it.run(),0)};
 const onKey=e=>{
  if(e.key==='Escape'){e.preventDefault();onClose()}
  else if(e.key==='ArrowDown'){e.preventDefault();setIdx(i=>Math.min(i+1,results.length-1))}
  else if(e.key==='ArrowUp'){e.preventDefault();setIdx(i=>Math.max(i-1,0))}
  else if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();run(results[idx])}
 };
 let lastGroup='';
 return <div className="cp-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><div className="cp" role="dialog" aria-modal="true" aria-label="Bảng lệnh" onKeyDown={onKey}>
  <label className="cp-input"><Search size={18}/><input ref={inputRef} value={q} onChange={e=>setQ(e.target.value)} placeholder="Tìm trang, khóa học hoặc hành động…" aria-label="Tìm kiếm nhanh" role="combobox" aria-expanded="true" aria-controls="cp-list" aria-activedescendant={results[idx]?'cp-'+results[idx].id:undefined}/><kbd>Esc</kbd></label>
  <div className="cp-list" id="cp-list" role="listbox" ref={listRef}>
   {results.length?results.map((it,i)=>{const head=it.group!==lastGroup;lastGroup=it.group;const I=it.icon;return <React.Fragment key={it.id}>{head&&<div className="cp-group">{it.group}</div>}<button id={'cp-'+it.id} role="option" aria-selected={i===idx} data-active={i===idx} className={'cp-item '+(i===idx?'on':'')} onMouseMove={()=>setIdx(i)} onClick={()=>run(it)}>{I&&<span className="cp-ico"><I size={16}/></span>}<span className="cp-copy"><b>{it.label}</b>{it.hint&&<small>{it.hint}</small>}</span>{i===idx&&<CornerDownLeft size={14} className="cp-enter"/>}</button></React.Fragment>})
   :<div className="cp-empty"><b>Không tìm thấy kết quả</b><span>Thử từ khóa khác, ví dụ "bài tập" hoặc tên khóa học.</span></div>}
  </div>
  <div className="cp-foot"><span><kbd>↑</kbd><kbd>↓</kbd> di chuyển</span><span><kbd>Enter</kbd> mở</span><span><kbd>Esc</kbd> đóng</span></div>
 </div></div>}
