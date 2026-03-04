const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const publicDir = path.join(__dirname, '..', 'public');

const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#818cf8"/>
      <stop offset="100%" style="stop-color:#6366f1"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="96" fill="url(#grad)"/>
  <circle cx="256" cy="200" r="80" fill="white" opacity="0.95"/>
  <text x="256" y="240" font-family="system-ui, -apple-system, sans-serif" font-size="90" font-weight="bold" fill="#6366f1" text-anchor="middle">📚</text>
  <rect x="140" y="320" width="232" height="40" rx="20" fill="white" opacity="0.9"/>
  <rect x="160" y="370" width="192" height="24" rx="12" fill="white" opacity="0.7"/>
  <rect x="180" y="410" width="152" height="20" rx="10" fill="white" opacity="0.5"/>
</svg>`;

async function generateIcons() {
    const sizes = [
        { name: 'icon-192.png', size: 192 },
        { name: 'icon-512.png', size: 512 }
    ];

    for (const { name, size } of sizes) {
        await sharp(Buffer.from(svgContent))
            .resize(size, size)
            .png()
            .toFile(path.join(publicDir, name));
        console.log(`Created ${name}`);
    }
    
    // Also create the SVG for web use
    fs.writeFileSync(path.join(publicDir, 'icon.svg'), svgContent);
    console.log('Created icon.svg');
}

generateIcons().catch(console.error);
