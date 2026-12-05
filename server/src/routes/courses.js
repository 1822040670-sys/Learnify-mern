import {Router} from 'express';import express from 'express';import fs from 'fs';import path from 'path';import crypto from 'crypto';import {fileURLToPath} from 'url';import {Course,Enrollment,Assignment} from '../models/index.js';import {protect,allow} from '../middleware/auth.js';import {asyncHandler} from '../utils/asyncHandler.js';import {escapeRegex,pick,safeUrl} from '../utils/helpers.js';const r=Router();
const COURSE_FIELDS=['title','description','category','level','thumbnail','isPublished'];
r.get('/',asyncHandler(async(req,res)=>{const kw=escapeRegex(String(req.query.q||'').slice(0,80));const q=kw?{$or:[{title:new RegExp(kw,'i')},{category:new RegExp(kw,'i')},{description:new RegExp(kw,'i')}]}:{};res.json(await Course.find({...q,isPublished:true}).populate('teacher','name').sort({createdAt:-1}));}));
r.get('/mine',protect,allow('teacher','admin'),asyncHandler(async(req,res)=>res.json(await Course.find(req.user.role==='admin'?{}:{teacher:req.user.id}).populate('teacher','name'))));
r.post('/',protect,allow('teacher','admin'),asyncHandler(async(req,res)=>{const data=pick(req.body,COURSE_FIELDS);data.title=String(data.title||'').trim();if(!data.title)return res.status(400).json({message:'Vui lòng nhập tên khóa học'});const c=await Course.create({...data,teacher:req.user.id,lessons:[]});res.status(201).json(c);}));
r.get('/:id',asyncHandler(async(req,res)=>{const c=await Course.findById(req.params.id).populate('teacher','name');if(!c)return res.status(404).json({message:'Không tìm thấy khóa học'});res.json(c);}));
r.put('/:id',protect,allow('teacher','admin'),asyncHandler(async(req,res)=>{const c=await Course.findById(req.params.id);if(!c)return res.status(404).json({message:'Không tìm thấy khóa học'});if(req.user.role!=='admin'&&String(c.teacher)!==req.user.id)return res.status(403).json({message:'Không thể sửa khóa học của người khác'});Object.assign(c,pick(req.body,COURSE_FIELDS));await c.save();res.json(c);}));
r.delete('/:id',protect,allow('teacher','admin'),asyncHandler(async(req,res)=>{const c=await Course.findById(req.params.id);if(!c)return res.status(404).json({message:'Không tìm thấy khóa học'});if(req.user.role!=='admin'&&String(c.teacher)!==req.user.id)return res.status(403).json({message:'Không thể xóa khóa học của người khác'});await Promise.all([c.deleteOne(),Enrollment.deleteMany({course:c.id}),Assignment.deleteMany({course:c.id})]);res.json({message:'Đã xóa khóa học'});}));
r.post('/:id/enroll',protect,allow('student'),asyncHandler(async(req,res)=>{const course=await Course.findById(req.params.id);if(!course)return res.status(404).json({message:'Không tìm thấy khóa học'});const e=await Enrollment.findOneAndUpdate({student:req.user.id,course:course.id},{student:req.user.id,course:course.id},{upsert:true,new:true,setDefaultsOnInsert:true});res.status(201).json(e);}));
r.delete('/:id/enroll',protect,allow('student'),asyncHandler(async(req,res)=>{const e=await Enrollment.findOneAndDelete({student:req.user.id,course:req.params.id});if(!e)return res.status(404).json({message:'Bạn chưa ghi danh khóa học này'});res.json({message:'Đã hủy ghi danh'});}));
r.get('/:id/roster',protect,allow('teacher','admin'),asyncHandler(async(req,res)=>{const c=await Course.findById(req.params.id);if(!c||req.user.role!=='admin'&&String(c.teacher)!==req.user.id)return res.status(403).json({message:'Không có quyền xem danh sách'});res.json(await Enrollment.find({course:c.id}).populate('student','name email'));}));
r.post('/:id/lessons',protect,allow('teacher','admin'),asyncHandler(async(req,res)=>{const c=await Course.findById(req.params.id);if(!c||req.user.role!=='admin'&&String(c.teacher)!==req.user.id)return res.status(403).json({message:'Không có quyền'});const l=pick(req.body,['title','type','content','url']);l.title=String(l.title||'').trim();if(!l.title)return res.status(400).json({message:'Vui lòng nhập tên bài học'});if(!['reading','video'].includes(l.type||'reading'))return res.status(400).json({message:'Loại bài học không hợp lệ'});if(l.url!==undefined){l.url=safeUrl(l.url);if(!l.url)return res.status(400).json({message:'Liên kết phải bắt đầu bằng http:// hoặc https://'})}l.order=c.lessons.length+1;c.lessons.push(l);await c.save();res.status(201).json(c);}));

// ===== THÊM MỚI: tải file bài đọc, xem file, xóa bài học =====
const UPLOAD_DIR=path.join(path.dirname(fileURLToPath(import.meta.url)),'../../uploads');
fs.mkdirSync(UPLOAD_DIR,{recursive:true});
const ALLOWED_EXT=['.pdf','.doc','.docx','.ppt','.pptx','.xls','.xlsx','.txt','.md','.png','.jpg','.jpeg','.gif','.webp'];
const MIME={'.pdf':'application/pdf','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.webp':'image/webp','.doc':'application/msword','.docx':'application/vnd.openxmlformats-officedocument.wordprocessingml.document','.ppt':'application/vnd.ms-powerpoint','.pptx':'application/vnd.openxmlformats-officedocument.presentationml.presentation','.xls':'application/vnd.ms-excel','.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
const canManage=(req,c)=>req.user.role==='admin'||String(c.teacher)===String(req.user.id);
const removeStored=name=>{if(!name)return;const f=path.join(UPLOAD_DIR,path.basename(name));fs.promises.unlink(f).catch(()=>{});};
// Giảng viên/admin tải file lên (body là dữ liệu file thô, tên file nằm trong query ?name=)
r.post('/:id/lessons/upload',protect,allow('teacher','admin'),express.raw({type:()=>true,limit:'50mb'}),asyncHandler(async(req,res)=>{
  const c=await Course.findById(req.params.id);
  if(!c)return res.status(404).json({message:'Không tìm thấy khóa học'});
  if(!canManage(req,c))return res.status(403).json({message:'Không có quyền'});
  const original=String(req.query.name||'tai-lieu').slice(0,200);
  const ext=path.extname(original).toLowerCase();
  if(!ALLOWED_EXT.includes(ext))return res.status(400).json({message:'Định dạng không được hỗ trợ. Hãy dùng PDF, Word, PowerPoint, Excel, TXT hoặc ảnh.'});
  if(!Buffer.isBuffer(req.body)||!req.body.length)return res.status(400).json({message:'File trống hoặc không đọc được'});
  const storedName=crypto.randomBytes(16).toString('hex')+ext;
  await fs.promises.writeFile(path.join(UPLOAD_DIR,storedName),req.body);
  c.lessons.push({title:String(req.query.title||original.replace(/\.[^.]+$/,'')).slice(0,200),type:'reading',file:{name:original,storedName,mime:MIME[ext]||'application/octet-stream',size:req.body.length}});
  await c.save();res.status(201).json(c);
}));
// Xem/tải file: admin, giảng viên chủ khóa, hoặc sinh viên đã ghi danh
r.get('/:id/lessons/:lessonId/file',protect,asyncHandler(async(req,res)=>{
  const c=await Course.findById(req.params.id);
  const l=c?.lessons.id(req.params.lessonId);
  if(!l?.file?.storedName)return res.status(404).json({message:'Bài học này không có file đính kèm'});
  const ok=canManage(req,c)||(req.user.role==='student'&&await Enrollment.exists({student:req.user.id,course:c.id}));
  if(!ok)return res.status(403).json({message:'Bạn cần ghi danh khóa học để xem tài liệu này'});
  const file=path.join(UPLOAD_DIR,path.basename(l.file.storedName));
  if(!fs.existsSync(file))return res.status(404).json({message:'File không còn tồn tại trên máy chủ'});
  res.setHeader('Content-Type',l.file.mime||'application/octet-stream');
  res.setHeader('Content-Disposition',`${req.query.download?'attachment':'inline'}; filename*=UTF-8''${encodeURIComponent(l.file.name)}`);
  res.sendFile(file);
}));
// Xóa bài học: chỉ admin hoặc giảng viên chủ khóa (sinh viên bị chặn bởi allow)
r.delete('/:id/lessons/:lessonId',protect,allow('teacher','admin'),asyncHandler(async(req,res)=>{
  const c=await Course.findById(req.params.id);
  if(!c)return res.status(404).json({message:'Không tìm thấy khóa học'});
  if(!canManage(req,c))return res.status(403).json({message:'Không thể xóa bài học của khóa học người khác'});
  const l=c.lessons.id(req.params.lessonId);
  if(!l)return res.status(404).json({message:'Không tìm thấy bài học'});
  removeStored(l.file?.storedName);
  c.lessons.pull(l._id);await c.save();
  // cập nhật lại tiến độ của sinh viên
  const ens=await Enrollment.find({course:c.id});
  await Promise.all(ens.map(e=>{e.completedLessons=e.completedLessons.filter(id=>id!==String(l._id));e.progress=c.lessons.length?Math.round(e.completedLessons.length/c.lessons.length*100):0;return e.save();}));
  res.json({message:'Đã xóa bài học',course:c});
}));

export default r;