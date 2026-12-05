import {Router} from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {User,Course,Enrollment} from '../models/index.js';
import {protect,allow,requireAdminGateway} from '../middleware/auth.js';
import {asyncHandler} from '../utils/asyncHandler.js';
const r=Router();
const pinAttempts=new Map();
r.post('/gateway/unlock',protect,allow('admin'),asyncHandler(async(req,res)=>{
  const pin=String(req.body.pin||''); const hash=process.env.ADMIN_GATEWAY_PIN_HASH;
  const attemptKey=`${req.user.id}:${req.ip}`; const attempt=pinAttempts.get(attemptKey)||{count:0,lockedUntil:0};
  if(attempt.lockedUntil>Date.now()) return res.status(429).json({message:'Bạn đã nhập sai PIN quá nhiều lần. Vui lòng thử lại sau 10 phút.'});
  if(!hash) return res.status(503).json({message:'Máy chủ chưa cấu hình mã PIN trung tâm quản trị. Hãy thiết lập ADMIN_GATEWAY_PIN_HASH trong server/.env.'});
  if(!/^\d{6}$/.test(pin)||!await bcrypt.compare(pin,hash)){attempt.count+=1;if(attempt.count>=5){attempt.count=0;attempt.lockedUntil=Date.now()+10*60*1000;}pinAttempts.set(attemptKey,attempt);return res.status(401).json({message:attempt.lockedUntil?'Sai PIN 5 lần. Tạm khóa xác minh trong 10 phút.':'Mã PIN không chính xác.'});}
  pinAttempts.delete(attemptKey);
  const gatewayToken=jwt.sign({id:req.user.id,scope:'admin-center'},process.env.JWT_SECRET,{expiresIn:'10m'});
  res.json({gatewayToken,expiresIn:600,message:'Đã mở khóa trung tâm quản trị.'});
}));
r.use(protect,allow('admin'),requireAdminGateway);
r.get('/stats',asyncHandler(async(req,res)=>res.json({users:await User.countDocuments(),courses:await Course.countDocuments(),enrollments:await Enrollment.countDocuments(),teachers:await User.countDocuments({role:'teacher'})})));
r.get('/users',asyncHandler(async(req,res)=>res.json(await User.find().select('-password').sort({createdAt:-1}))));
r.patch('/users/:id',asyncHandler(async(req,res)=>{
 const target=await User.findById(req.params.id); if(!target)return res.status(404).json({message:'Không tìm thấy người dùng'});
 if(target.isSuperAdmin && !req.user.isSuperAdmin)return res.status(403).json({message:'Chỉ Super Admin mới được thay đổi tài khoản quản trị tối cao.'});
 if(target.isSuperAdmin && req.body.isActive===false)return res.status(403).json({message:'Không thể khóa tài khoản Super Admin.'});
 if(target.id===req.user.id && req.body.isActive===false)return res.status(400).json({message:'Không thể tự khóa tài khoản đang đăng nhập.'});
 if(req.body.role && !['admin','teacher','student'].includes(req.body.role))return res.status(400).json({message:'Vai trò không hợp lệ.'});
 if(target.isSuperAdmin && req.body.role && req.body.role!=='admin')return res.status(403).json({message:'Không thể thay đổi vai trò Super Admin.'});
 if(req.body.isActive!==undefined)target.isActive=!!req.body.isActive;
 if(req.body.role!==undefined)target.role=req.body.role;
 await target.save(); res.json(await User.findById(target.id).select('-password'));
}));
r.delete('/users/:id',asyncHandler(async(req,res)=>{const target=await User.findById(req.params.id);if(!target)return res.status(404).json({message:'Không tìm thấy người dùng'});if(target.id===req.user.id||target.isSuperAdmin)return res.status(403).json({message:'Không thể xóa tài khoản của bạn hoặc Super Admin.'});await target.deleteOne();res.json({message:'Đã xóa người dùng'});}));
export default r;
