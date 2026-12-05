import 'dotenv/config';import express from 'express';import cors from 'cors';import helmet from 'helmet';import morgan from 'morgan';import connectDB from './config/db.js';import auth from './routes/auth.js';import courses from './routes/courses.js';import learning from './routes/learning.js';import admin from './routes/admin.js';
import messages from './routes/messages.js';import live from './routes/live.js';import certificates from './routes/certificates.js';import insights from './routes/insights.js';import {rateLimit} from './utils/rateLimit.js';

// Chặn khởi động với JWT_SECRET yếu: ai biết secret mẫu có thể tự ký token đăng nhập.
const WEAK_SECRETS=['','replace_this_with_a_long_random_secret','replace_with_a_long_random_secret','secret','changeme'];
if(WEAK_SECRETS.includes(process.env.JWT_SECRET||'')||String(process.env.JWT_SECRET).length<24){
  if(process.env.NODE_ENV==='production'){console.error('JWT_SECRET quá yếu hoặc chưa cấu hình. Hãy đặt chuỗi ngẫu nhiên dài ≥ 32 ký tự trong server/.env');process.exit(1)}
  console.warn('⚠️  JWT_SECRET đang yếu. Chỉ chấp nhận khi chạy thử trên máy cá nhân — hãy đổi trước khi triển khai thật.');
}

const app=express();
app.set('trust proxy',1);
app.use(helmet());
const origins=(process.env.CLIENT_URL||'http://localhost:5173').split(',').map(s=>s.trim()).filter(Boolean);
app.use(cors({origin:origins}));
app.use(express.json({limit:'2mb'}));
app.use(morgan(process.env.NODE_ENV==='production'?'combined':'dev'));

app.get('/api/health',(req,res)=>res.json({status:'ok',app:'Learnify API',version:'12.0.0',uptime:Math.round(process.uptime())}));
// Chống dò mật khẩu: tối đa 20 lần đăng nhập/đăng ký mỗi 15 phút cho mỗi IP
const authLimiter=rateLimit({windowMs:15*60*1000,max:20,message:'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau 15 phút.'});
app.use('/api/auth/login',authLimiter);app.use('/api/auth/register',authLimiter);
app.use('/api/auth',auth);
app.use('/api/courses',insights); // phải đứng trước courses để /insights/overview không bị hiểu là :id
app.use('/api/courses',courses);
app.use('/api/learning',learning);
app.use('/api/messages',messages);
app.use('/api/live',live);
app.use('/api/certificates',certificates);
app.use('/api/admin',admin);
app.use((req,res)=>res.status(404).json({message:'API không tồn tại'}));
app.use((err,req,res,next)=>{
  if(err.name==='CastError')return res.status(400).json({message:'Mã không hợp lệ'});
  if(err.name==='ValidationError')return res.status(400).json({message:Object.values(err.errors).map(e=>e.message).join('; ')||'Dữ liệu không hợp lệ'});
  if(err.type==='entity.parse.failed')return res.status(400).json({message:'Dữ liệu gửi lên không đúng định dạng JSON'});
  if(err.code===11000)return res.status(409).json({message:'Dữ liệu đã tồn tại'});
  if(!err.status||err.status>=500)console.error(err);
  res.status(err.status||500).json({message:err.status&&err.status<500?err.message:(process.env.NODE_ENV==='production'?'Lỗi máy chủ':(err.message||'Lỗi máy chủ'))});
});
const PORT=process.env.PORT||5000;connectDB().then(()=>app.listen(PORT,()=>console.log(`API running at http://localhost:${PORT}`))).catch(e=>{console.error(e.message);process.exit(1)});
