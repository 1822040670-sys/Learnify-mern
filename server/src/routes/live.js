// Lớp học trực tuyến: giảng viên lên lịch buổi học, sinh viên đã ghi danh xem lịch và vào phòng (v12).
// Phòng mặc định dùng Jitsi Meet (miễn phí, không cần tài khoản); có thể thay bằng link Google Meet/Zoom.
import {Router} from 'express';
import crypto from 'crypto';
import {Course,Enrollment,LiveSession} from '../models/index.js';
import {protect,allow} from '../middleware/auth.js';
import {asyncHandler} from '../utils/asyncHandler.js';
import {isId,httpError,safeUrl} from '../utils/helpers.js';

const r=Router();
r.use(protect);
const canManage=(user,c)=>user.role==='admin'||String(c.teacher)===String(user.id);

const view=s=>{const o=s.toObject();const start=new Date(o.startsAt).getTime(),end=start+o.durationMin*60000,now=Date.now();
  return {...o,status:now<start?(start-now<=15*60000?'soon':'upcoming'):now<=end?'live':'ended',joinUrl:o.meetUrl||`https://meet.jit.si/${o.room}`}};

r.get('/',asyncHandler(async(req,res)=>{
  let courseIds;
  if(req.user.role==='admin')courseIds=null;
  else if(req.user.role==='teacher')courseIds=(await Course.find({teacher:req.user.id}).select('_id')).map(c=>c._id);
  else courseIds=(await Enrollment.find({student:req.user.id}).select('course')).map(e=>e.course);
  const since=new Date(Date.now()-14*864e5);
  const q={startsAt:{$gte:since},...(courseIds?{course:{$in:courseIds}}:{})};
  const list=await LiveSession.find(q).populate('course','title').sort({startsAt:1}).limit(100);
  res.json(list.map(view));
}));

r.post('/',allow('teacher','admin'),asyncHandler(async(req,res)=>{
  if(!isId(req.body.course))throw httpError(400,'Vui lòng chọn khóa học');
  const c=await Course.findById(req.body.course);
  if(!c)throw httpError(404,'Không tìm thấy khóa học');
  if(!canManage(req.user,c))throw httpError(403,'Bạn chỉ có thể tạo buổi học cho khóa học của mình');
  const title=String(req.body.title||'').trim();
  if(!title)throw httpError(400,'Vui lòng nhập tên buổi học');
  const startsAt=new Date(req.body.startsAt);
  if(Number.isNaN(startsAt.getTime()))throw httpError(400,'Thời gian bắt đầu không hợp lệ');
  if(startsAt.getTime()<Date.now()-5*60000)throw httpError(400,'Thời gian bắt đầu phải ở tương lai');
  const durationMin=Math.min(480,Math.max(5,Number(req.body.durationMin)||60));
  let meetUrl='';
  if(req.body.meetUrl){meetUrl=safeUrl(req.body.meetUrl);if(!meetUrl)throw httpError(400,'Link phòng học phải bắt đầu bằng http:// hoặc https://')}
  const s=await LiveSession.create({course:c.id,title:title.slice(0,200),description:String(req.body.description||'').slice(0,1000),startsAt,durationMin,meetUrl,room:'learnify-'+crypto.randomBytes(6).toString('hex'),createdBy:req.user.id});
  await s.populate('course','title');
  res.status(201).json(view(s));
}));

r.delete('/:id',allow('teacher','admin'),asyncHandler(async(req,res)=>{
  if(!isId(req.params.id))throw httpError(400,'Mã buổi học không hợp lệ');
  const s=await LiveSession.findById(req.params.id);
  if(!s)throw httpError(404,'Không tìm thấy buổi học');
  const c=await Course.findById(s.course);
  if(!c||!canManage(req.user,c))throw httpError(403,'Không có quyền xóa buổi học này');
  await s.deleteOne();
  res.json({message:'Đã hủy buổi học'});
}));

export default r;
