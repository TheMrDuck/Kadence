const { chromium } = require('playwright');
const path = require('path');

(async () => {
    console.log('Starting PWA icon generation...');
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    
    const svgPath = 'file:///' + path.resolve(__dirname, '../public/icon.svg').replace(/\\/g, '/');
    console.log(`Navigating to SVG: ${svgPath}`);
    
    // Generate 192x192 Icon
    console.log('Generating icon-192.png...');
    await page.setViewportSize({ width: 192, height: 192 });
    await page.goto(svgPath, { waitUntil: 'networkidle' });
    await page.screenshot({ 
        path: path.resolve(__dirname, '../public/icon-192.png'),
        omitBackground: true 
    });
    
    // Generate 512x512 Icon
    console.log('Generating icon-512.png...');
    await page.setViewportSize({ width: 512, height: 512 });
    await page.goto(svgPath, { waitUntil: 'networkidle' });
    await page.screenshot({ 
        path: path.resolve(__dirname, '../public/icon-512.png'),
        omitBackground: true 
    });
    
    console.log('PWA icons successfully generated!');
    await browser.close();
})();
