// Đánh giá khóa học + thống kê cho giảng viên (v12). Mount TRƯỚC routes/courses.js.
import {Router} from 'express';
import {Course,Enrollment,Assignment,Submission,Review} from '../models/index.js';
import {protect,allow} from '../middleware/auth.js';
import {asyncHandler} from '../utils/asyncHandler.js';
import {isId,httpError} from '../utils/helpers.js';

const r=Router();
const owns=(user,c)=>user.role==='admin'||String(c.teacher)===String(user.id);
const avg=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):0;

async function pendingByCourse(courseIds){
  const as=await Assignment.find({course:{$in:courseIds}}).select('_id course');
  const subs=await Submission.find({assignment:{$in:as.map(a=>a._id)},score:null}).select('assignment');
  const courseOf=new Map(as.map(a=>[String(a._id),String(a.course)]));
  const out={};subs.forEach(s=>{const c=courseOf.get(String(s.assignment));if(c)out[c]=(out[c]||0)+1});
  return out;
}

// Tổng quan cho giảng viên/admin: mỗi khóa có bao nhiêu học viên, tiến độ TB, bài chờ chấm
r.get('/insights/overview',protect,allow('teacher','admin'),asyncHandler(async(req,res)=>{
  const courses=await Course.find(req.user.role==='admin'?{}:{teacher:req.user.id}).select('title lessons ratingAvg ratingCount');
  const ids=courses.map(c=>c._id);
  const ens=await Enrollment.find({course:{$in:ids}}).select('course progress student');
  const pending=await pendingByCourse(ids);
  const rows=courses.map(c=>{const list=ens.filter(e=>String(e.course)===String(c._id));return{_id:c._id,title:c.title,lessons:c.lessons.length,students:list.length,avgProgress:avg(list.map(e=>e.progress||0)),completed:list.filter(e=>(e.progress||0)>=100).length,pendingGrading:pending[String(c._id)]||0,ratingAvg:c.ratingAvg||0,ratingCount:c.ratingCount||0}});
  res.json({totals:{courses:rows.length,students:new Set(ens.map(e=>String(e.student))).size||ens.length,enrollments:ens.length,pendingGrading:rows.reduce((t,x)=>t+x.pendingGrading,0)},courses:rows});
}));

// Chi tiết một khóa: bao nhiêu học viên đã hoàn thành từng bài học
r.get('/:id/analytics',protect,allow('teacher','admin'),asyncHandler(async(req,res)=>{
  if(!isId(req.params.id))throw httpError(400,'Mã khóa học không hợp lệ');
  const c=await Course.findById(req.params.id);
  if(!c)throw httpError(404,'Không tìm thấy khóa học');
  if(!owns(req.user,c))throw httpError(403,'Bạn không có quyền xem thống kê khóa học này');
  const ens=await Enrollment.find({course:c.id}).select('progress completedLessons');
  res.json({students:ens.length,avgProgress:avg(ens.map(e=>e.progress||0)),completed:ens.filter(e=>(e.progress||0)>=100).length,lessons:c.lessons.map(l=>({_id:l._id,title:l.title,completed:ens.filter(e=>e.completedLessons.includes(String(l._id))).length}))});
}));

r.get('/:id/reviews',asyncHandler(async(req,res)=>{
  if(!isId(req.params.id))throw httpError(400,'Mã khóa học không hợp lệ');
  const list=await Review.find({course:req.params.id}).populate('student','name').sort({updatedAt:-1}).limit(50);
  const c=await Course.findById(req.params.id).select('ratingAvg ratingCount');
  res.json({ratingAvg:c?.ratingAvg||0,ratingCount:c?.ratingCount||0,reviews:list.filter(x=>x.student).map(x=>({_id:x._id,studentId:x.student._id,name:x.student.name,rating:x.rating,comment:x.comment,at:x.updatedAt})),});
}));

r.post('/:id/reviews',protect,allow('student'),asyncHandler(async(req,res)=>{
  if(!isId(req.params.id))throw httpError(400,'Mã khóa học không hợp lệ');
  const rating=Math.round(Number(req.body.rating));
  if(!(rating>=1&&rating<=5))throw httpError(400,'Số sao phải từ 1 đến 5');
  if(!(await Enrollment.exists({student:req.user.id,course:req.params.id})))throw httpError(403,'Chỉ học viên đã ghi danh mới được đánh giá khóa học');
  const comment=String(req.body.comment||'').trim().slice(0,600);
  const rev=await Review.findOneAndUpdate({course:req.params.id,student:req.user.id},{rating,comment},{upsert:true,new:true,setDefaultsOnInsert:true});
  const all=await Review.find({course:req.params.id}).select('rating');
  const ratingAvg=Math.round(all.reduce((t,x)=>t+x.rating,0)/all.length*10)/10;
  await Course.findByIdAndUpdate(req.params.id,{ratingAvg,ratingCount:all.length});
  res.status(201).json({_id:rev._id,rating:rev.rating,comment:rev.comment,ratingAvg,ratingCount:all.length});
}));

export default r;
