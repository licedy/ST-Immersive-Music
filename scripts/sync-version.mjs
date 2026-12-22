// 版本号一键同步脚本：以 package.json 的 version 为唯一源头，同步更新：
// 1. manifest.json
// 2. src/constants.js
// 3. preview/index.html

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const pkgPath = path.join(rootDir, 'package.json');
const manifestPath = path.join(rootDir, 'manifest.json');
const constantsPath = path.join(rootDir, 'src/constants.js');
const previewHtmlPath = path.join(rootDir, 'preview/index.html');
const readmePath = path.join(rootDir, 'README.md');

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const version = String(pkg.version || '').trim();
if (!version) {
    throw new Error('package.json 中缺少有效的 version 字段');
}

// 1. manifest.json
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
manifest.version = version;
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

// 2. src/constants.js
if (fs.existsSync(constantsPath)) {
    const rawConstants = fs.readFileSync(constantsPath, 'utf8');
    const nextConstants = rawConstants.replace(
        /const PLUGIN_VERSION = '[^']+';/,
        `const PLUGIN_VERSION = '${version}';`,
    );
    fs.writeFileSync(constantsPath, nextConstants, 'utf8');
}

// 3. preview/index.html
if (fs.existsSync(previewHtmlPath)) {
    const rawPreview = fs.readFileSync(previewHtmlPath, 'utf8');
    const nextPreview = rawPreview.replace(
        /(<span id="preview-version"[^>]*>)v[^<]+(<\/span>)/,
        `$1v${version}$2`,
    );
    fs.writeFileSync(previewHtmlPath, nextPreview, 'utf8');
}

// 4. README.md 顶部当前版本
if (fs.existsSync(readmePath)) {
    const rawReadme = fs.readFileSync(readmePath, 'utf8');
    const nextReadme = rawReadme.replace(
        /\*\*当前版本\*\*：`[^`]+`/,
        `**当前版本**：\`${version}\``,
    );
    fs.writeFileSync(readmePath, nextReadme, 'utf8');
}

console.log(`[sync-version] 已同步版本号至 v${version}`);
