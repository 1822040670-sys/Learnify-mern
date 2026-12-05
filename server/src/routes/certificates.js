// Chứng chỉ hoàn thành có mã xác thực công khai (v12).
import {Router} from 'express';
import crypto from 'crypto';
import {Certificate,Enrollment,Course} from '../models/index.js';
import {protect,allow} from '../middleware/auth.js';
import {asyncHandler} from '../utils/asyncHandler.js';
import {isId,httpError} from '../utils/helpers.js';
import {rateLimit} from '../utils/rateLimit.js';

const r=Router();
// Mã chứng chỉ không đoán được: HMAC(student:course) ký bằng JWT_SECRET, dạng LFY-XXXX-XXXX-XXXX
const makeCode=(student,course)=>{const h=crypto.createHmac('sha256',process.env.JWT_SECRET).update(`${student}:${course}`).digest('hex').toUpperCase();return `LFY-${h.slice(0,4)}-${h.slice(4,8)}-${h.slice(8,12)}`};
const shape=(cert,studentName,course)=>({code:cert.code,issuedAt:cert.issuedAt,studentName,courseTitle:course.title,teacherName:course.teacher?.name||'Learnify'});

// Sinh viên nhận (hoặc lấy lại) chứng chỉ khi đã hoàn thành 100%
r.post('/issue/:courseId',protect,allow('student'),asyncHandler(async(req,res)=>{
  if(!isId(req.params.courseId))throw httpError(400,'Mã khóa học không hợp lệ');
  const e=await Enrollment.findOne({student:req.user.id,course:req.params.courseId});
  if(!e)throw httpError(404,'Bạn chưa ghi danh khóa học này');
  if((e.progress||0)<100)throw httpError(400,'Bạn cần hoàn thành 100% khóa học để nhận chứng chỉ');
  const course=await Course.findById(req.params.courseId).populate('teacher','name');
  if(!course)throw httpError(404,'Không tìm thấy khóa học');
  const cert=await Certificate.findOneAndUpdate({student:req.user.id,course:course.id},{$setOnInsert:{code:makeCode(req.user.id,course.id),issuedAt:new Date()}},{upsert:true,new:true});
  res.json(shape(cert,req.user.name,course));
}));

// Ai cũng có thể xác thực một mã chứng chỉ (nhà tuyển dụng, trường học...)
r.get('/verify/:code',rateLimit({windowMs:60000,max:30}),asyncHandler(async(req,res)=>{
  const code=String(req.params.code||'').trim().toUpperCase();
  if(!/^LFY-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/.test(code))throw httpError(400,'Mã chứng chỉ không đúng định dạng (LFY-XXXX-XXXX-XXXX)');
  const cert=await Certificate.findOne({code}).populate('student','name').populate({path:'course',select:'title teacher',populate:{path:'teacher',select:'name'}});
  if(!cert||!cert.student||!cert.course)throw httpError(404,'Không tìm thấy chứng chỉ với mã này');
  res.json({valid:true,...shape(cert,cert.student.name,cert.course)});
}));

export default r;
