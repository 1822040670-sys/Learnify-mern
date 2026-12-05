// Tin nhắn trực tiếp giữa các thành viên có chung khóa học (v12).
// Client dùng polling nhẹ (4 giây/lần) nên không cần thêm thư viện realtime.
import {Router} from 'express';
import mongoose from 'mongoose';
import {User,Course,Enrollment,Message} from '../models/index.js';
import {protect} from '../middleware/auth.js';
import {asyncHandler} from '../utils/asyncHandler.js';
import {isId,httpError} from '../utils/helpers.js';
import {rateLimit} from '../utils/rateLimit.js';

const r=Router();
r.use(protect);

// Danh sách người mà người dùng hiện tại được phép nhắn tin
async function contactIds(user){
  if(user.role==='admin'){return (await User.find({isActive:true,_id:{$ne:user._id}}).select('_id').limit(300)).map(u=>String(u._id))}
  const set=new Set();
  if(user.role==='teacher'){
    const courses=await Course.find({teacher:user._id}).select('_id');
    const ens=await Enrollment.find({course:{$in:courses.map(c=>c._id)}}).select('student');
    ens.forEach(e=>set.add(String(e.student)));
    (await User.find({role:'admin',isActive:true}).select('_id')).forEach(a=>set.add(String(a._id)));
  }else{
    const mine=await Enrollment.find({student:user._id}).select('course');
    const ids=mine.map(e=>e.course);
    (await Course.find({_id:{$in:ids}}).select('teacher')).forEach(c=>set.add(String(c.teacher)));
    (await Enrollment.find({course:{$in:ids},student:{$ne:user._id}}).select('student')).forEach(e=>set.add(String(e.student)));
  }
  set.delete(String(user._id));
  return [...set];
}
const publicPerson=u=>({_id:u._id,name:u.name,role:u.role});

r.get('/contacts',asyncHandler(async(req,res)=>{
  const ids=await contactIds(req.user);
  const users=await User.find({_id:{$in:ids},isActive:true}).select('name role').sort({name:1});
  res.json(users.map(publicPerson));
}));

r.get('/threads',asyncHandler(async(req,res)=>{
  const me=new mongoose.Types.ObjectId(req.user.id);
  const rows=await Message.aggregate([
    {$match:{$or:[{from:me},{to:me}]}},
    {$sort:{createdAt:-1}},
    {$group:{_id:{$cond:[{$eq:['$from',me]},'$to','$from']},last:{$first:'$$ROOT'},unread:{$sum:{$cond:[{$and:[{$eq:['$to',me]},{$lte:['$readAt',null]}]},1,0]}}}},
    {$sort:{'last.createdAt':-1}},{$limit:100}
  ]);
  const people=await User.find({_id:{$in:rows.map(x=>x._id)}}).select('name role');
  const byId=new Map(people.map(p=>[String(p._id),p]));
  res.json(rows.filter(x=>byId.has(String(x._id))).map(x=>({person:publicPerson(byId.get(String(x._id))),last:{text:x.last.text,at:x.last.createdAt,mine:String(x.last.from)===req.user.id},unread:x.unread})));
}));

r.get('/unread-count',asyncHandler(async(req,res)=>res.json({count:await Message.countDocuments({to:req.user.id,readAt:null})})));

r.get('/with/:userId',asyncHandler(async(req,res)=>{
  if(!isId(req.params.userId))throw httpError(400,'Mã người dùng không hợp lệ');
  const other=await User.findById(req.params.userId).select('name role isActive');
  if(!other)throw httpError(404,'Không tìm thấy người dùng');
  const q={$or:[{from:req.user.id,to:other.id},{from:other.id,to:req.user.id}]};
  const after=req.query.after?new Date(String(req.query.after)):null;
  if(after&&!Number.isNaN(after.getTime()))q.createdAt={$gt:after};
  const msgs=await Message.find(q).sort({createdAt:-1}).limit(200);
  msgs.reverse();
  await Message.updateMany({from:other.id,to:req.user.id,readAt:null},{readAt:new Date()});
  res.json({person:publicPerson(other),messages:msgs.map(m=>({_id:m._id,text:m.text,at:m.createdAt,mine:String(m.from)===req.user.id,read:!!m.readAt}))});
}));

r.post('/with/:userId',rateLimit({windowMs:60000,max:60,message:'Bạn gửi tin nhắn quá nhanh, hãy chờ một chút.',keyFn:req=>req.user?.id||req.ip}),asyncHandler(async(req,res)=>{
  if(!isId(req.params.userId))throw httpError(400,'Mã người dùng không hợp lệ');
  const text=String(req.body.text||'').trim();
  if(!text)throw httpError(400,'Tin nhắn không được để trống');
  if(text.length>2000)throw httpError(400,'Tin nhắn tối đa 2000 ký tự');
  const other=await User.findById(req.params.userId).select('isActive');
  if(!other||!other.isActive)throw httpError(404,'Không tìm thấy người dùng');
  if(!(await contactIds(req.user)).includes(String(other._id)))throw httpError(403,'Bạn chỉ có thể nhắn tin với người cùng khóa học.');
  const m=await Message.create({from:req.user.id,to:other.id,text});
  res.status(201).json({_id:m._id,text:m.text,at:m.createdAt,mine:true,read:false});
}));

export default r;
