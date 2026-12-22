// 纯原生 ES Module 语法与版本一致性校验脚本（供 npm run build / npm run lint 调用，不生成任何编译目录）

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function collectJsFiles(dir, acc = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name === '.git') continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            collectJsFiles(full, acc);
        } else if (/\.(?:js|mjs)$/.test(entry.name)) {
            acc.push(full);
        }
    }
    return acc;
}

const files = collectJsFiles(rootDir);
for (const file of files) {
    execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

// 校验版本号四处一致性
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, 'manifest.json'), 'utf8'));
const constantsTxt = fs.readFileSync(path.join(rootDir, 'src/constants.js'), 'utf8');
const previewTxt = fs.readFileSync(path.join(rootDir, 'preview/index.html'), 'utf8');

const expectedVersion = String(pkg.version || '').trim();
const constantsMatch = constantsTxt.match(/const PLUGIN_VERSION = '([^']+)';/);
const previewMatch = previewTxt.match(/<span id="preview-version"[^>]*>v([^<]+)<\/span>/);

if (manifest.version !== expectedVersion) {
    throw new Error(`版本不一致：package.json (${expectedVersion}) !== manifest.json (${manifest.version})`);
}
if (!constantsMatch || constantsMatch[1] !== expectedVersion) {
    throw new Error(`版本不一致：src/constants.js (${constantsMatch?.[1]}) !== ${expectedVersion}`);
}
if (!previewMatch || previewMatch[1] !== expectedVersion) {
    throw new Error(`版本不一致：preview/index.html (${previewMatch?.[1]}) !== ${expectedVersion}`);
}

console.log(`[check-syntax] 已通过 ${files.length} 个 ES Module 文件语法检查，当前一致版本 v${expectedVersion}`);
