import 'dotenv/config';import fs from 'node:fs';import path from 'node:path';import readline from 'node:readline/promises';import connectDB from './config/db.js';import * as Models from './models/index.js';
// Khôi phục từ bản sao lưu: npm run restore -- backups/<thư mục>
const dir=process.argv[2];
if(!dir||!fs.existsSync(dir)){console.log('Cách dùng: npm run restore -- backups/<tên thư mục sao lưu>');process.exit(1)}
const rl=readline.createInterface({input:process.stdin,output:process.stdout});
const ans=await rl.question('⚠️  Dữ liệu hiện tại sẽ bị THAY bằng bản sao lưu này. Gõ KHOIPHUC để tiếp tục: ');rl.close();
if(ans.trim()!=='KHOIPHUC'){console.log('Đã hủy.');process.exit(0)}
await connectDB();
for(const M of Object.values(Models)){
  if(!M?.modelName)continue;
  const file=path.join(dir,M.modelName+'.json');if(!fs.existsSync(file))continue;
  const docs=JSON.parse(fs.readFileSync(file,'utf-8'));
  await M.deleteMany({});if(docs.length)await M.insertMany(docs,{ordered:false});
  console.log(`✓ ${M.modelName}: ${docs.length} bản ghi`);
}
console.log('Khôi phục xong.');process.exit(0);
