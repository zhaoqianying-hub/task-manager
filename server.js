/**
 * 本地开发入口：node server.js
 * 生产环境（Vercel）不走这个文件，由 api/index.js 作为 Serverless Function 运行
 */
require('dotenv').config();
const app = require('./api/index');

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`✅ 后端已启动: http://localhost:${PORT}`);
  console.log(
    `   Supabase: ${process.env.SUPABASE_URL || '（未配置，请在 .env 中填写）'}`
  );
});
