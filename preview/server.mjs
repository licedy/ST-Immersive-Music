// 极简静态预览服务（零外部依赖，仅服务 /preview/index.html 以消除 AI Studio Build 3000 端口预览报错）

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(__dirname, 'index.html');
const PORT = Number(process.env.PORT || 3000);

const server = http.createServer((req, res) => {
    const urlPath = (req.url || '/').split('?')[0];
    if (urlPath === '/healthz') {
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('ok');
        return;
    }

    try {
        const html = fs.readFileSync(htmlPath, 'utf8');
        res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-cache',
        });
        res.end(html);
    } catch (error) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`Preview read error: ${error.message}`);
    }
});

server.listen(PORT, '0.0.0.0', () => {
    console.log(`[preview] 静态发布说明页已启动: http://0.0.0.0:${PORT}`);
});
