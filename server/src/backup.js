import 'dotenv/config';import fs from 'node:fs';import path from 'node:path';import connectDB from './config/db.js';import * as Models from './models/index.js';
// Sao lưu toàn bộ dữ liệu ra file JSON: npm run backup  ->  server/backups/<thời gian>/
await connectDB();
const dir=path.join(process.cwd(),'backups',new Date().toISOString().replace(/[:.]/g,'-'));
fs.mkdirSync(dir,{recursive:true});
for(const M of Object.values(Models)){
  if(!M?.modelName)continue;
  const q=M.find();if(M.modelName==='User')q.select('+password'); // giữ mật khẩu đã băm để khôi phục đăng nhập được
  const docs=await q.lean();
  fs.writeFileSync(path.join(dir,M.modelName+'.json'),JSON.stringify(docs,null,2));
  console.log(`✓ ${M.modelName}: ${docs.length} bản ghi`);
}
console.log('Đã sao lưu vào',dir);process.exit(0);
