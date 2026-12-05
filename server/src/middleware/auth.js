import jwt from 'jsonwebtoken';import {User} from '../models/index.js';
export async function protect(req,res,next){try{const token=req.headers.authorization?.startsWith('Bearer ')?req.headers.authorization.split(' ')[1]:null;if(!token)return res.status(401).json({message:'Vui lòng đăng nhập'});const decoded=jwt.verify(token,process.env.JWT_SECRET);const user=await User.findById(decoded.id);if(!user||!user.isActive)return res.status(401).json({message:'Tài khoản không hợp lệ hoặc đã bị khóa'});req.user=user;next();}catch(e){res.status(401).json({message:'Phiên đăng nhập hết hạn hoặc không hợp lệ'});}}
export const allow=(...roles)=>(req,res,next)=>roles.includes(req.user.role)?next():res.status(403).json({message:'Bạn không có quyền thực hiện thao tác này'});

export function requireAdminGateway(req,res,next){
  try {
    if(req.user?.role!=='admin') return res.status(403).json({message:'Chỉ quản trị viên mới được truy cập trung tâm quản trị.'});
    const token=req.headers['x-admin-gateway'];
    if(!token) return res.status(423).json({message:'Vui lòng mở khóa trung tâm quản trị bằng mã PIN.'});
    const payload=jwt.verify(token,process.env.JWT_SECRET);
    if(payload.scope!=='admin-center'||payload.id!==req.user.id) return res.status(403).json({message:'Phiên quản trị không hợp lệ.'});
    req.adminGateway=payload; next();
  } catch(e){ return res.status(423).json({message:'Phiên quản trị đã hết hạn. Vui lòng nhập lại mã PIN.'}); }
}
