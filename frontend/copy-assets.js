/**
 * Script untuk copy CSS dan seluruh JS dari `src` ke `public/src`
 * Dijalankan otomatis saat build atau serve
 */

const fs = require('fs');
const path = require('path');

function copyFileSyncWithDirs(srcPath, destPath) {
    const destDir = path.dirname(destPath);
    if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
    fs.copyFileSync(srcPath, destPath);
}

function copyDirSync(srcDir, destDir) {
    if (!fs.existsSync(srcDir)) return;
    if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });

    const items = fs.readdirSync(srcDir, { withFileTypes: true });
    items.forEach(item => {
        const srcItem = path.join(srcDir, item.name);
        const destItem = path.join(destDir, item.name);
        if (item.isDirectory()) {
            copyDirSync(srcItem, destItem);
        } else if (item.isFile()) {
            copyFileSyncWithDirs(srcItem, destItem);
            console.log(`✓ Copied ${path.relative(__dirname, srcItem)} -> ${path.relative(__dirname, destItem)}`);
        }
    });
}

const base = __dirname;

// Copy compiled CSS (if exists)
const cssSrc = path.join(base, 'src', 'css', 'output.css');
const cssDest = path.join(base, 'public', 'src', 'css', 'output.css');
if (fs.existsSync(cssSrc)) {
    copyFileSyncWithDirs(cssSrc, cssDest);
    console.log(`✓ Copied CSS to ${path.relative(base, cssDest)}`);
} else {
    console.warn(`⚠ CSS source not found: ${path.relative(base, cssSrc)}`);
}

// Copy all JS from src/js -> public/src/js
const jsSrcDir = path.join(base, 'src', 'js');
const jsDestDir = path.join(base, 'public', 'src', 'js');
copyDirSync(jsSrcDir, jsDestDir);

// Optional: copy other assets if needed (images, geo, components)
const assetsToCopy = [
    { src: path.join(base, 'src', 'css'), dest: path.join(base, 'public', 'src', 'css') }
];

assetsToCopy.forEach(item => {
    // already handled css above; keep placeholder for future
});


