#!/usr/bin/env node
/**
 * Automated QA Diagnostic Script for Portfolio Site (ESM)
 * Validates HTML pages, CSS balance, Vite multi-page inputs, JS modules, and legacy link hygiene.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('Running Portfolio QA Diagnostics...\n');

const errors = [];
const warnings = [];

const htmlPages = [
    'index.html',
    'case-studies/index.html',
    'case-studies/hotel-connectivity-onboarding.html',
    'case-studies/per-person-xml-pricing.html',
    'case-studies/connectivity-troubleshooting.html',
    'case-studies/multi-property-rollout.html',
    'tools/remarks-parser.html',
    'tools/bulk-runner.html'
];

function validateCSS() {
    console.log('Validating CSS...');
    const cssPath = path.join(__dirname, 'src/style.css');
    const css = fs.readFileSync(cssPath, 'utf8');
    const opens = (css.match(/{/g) || []).length;
    const closes = (css.match(/}/g) || []).length;

    if (opens !== closes) {
        errors.push(`CSS: Mismatched braces (${opens} opens, ${closes} closes)`);
    } else {
        console.log(`  OK: Braces balanced (${opens} pairs, ${(css.length / 1024).toFixed(2)} KB)`);
    }
}

function validateHTML() {
    console.log('\nValidating HTML pages...');
    htmlPages.forEach((file) => {
        const htmlPath = path.join(__dirname, file);
        if (!fs.existsSync(htmlPath)) {
            errors.push(`HTML: Missing page ${file}`);
            return;
        }

        const html = fs.readFileSync(htmlPath, 'utf8');
        if (!html.includes('<!DOCTYPE html>')) errors.push(`HTML ${file}: Missing DOCTYPE`);
        if (!html.includes('</html>')) errors.push(`HTML ${file}: Missing closing </html>`);
        if (!html.includes('</head>')) errors.push(`HTML ${file}: Missing closing </head>`);
        if (!html.includes('</body>')) errors.push(`HTML ${file}: Missing closing </body>`);
        if (!html.includes('mobile-menu-btn')) errors.push(`HTML ${file}: Missing mobile-menu-btn`);
        if (!html.includes('rel="icon"')) errors.push(`HTML ${file}: Missing favicon link`);
        if (!html.includes("localStorage.getItem('theme')")) errors.push(`HTML ${file}: Missing flash-free theme initializer`);
        if (html.includes('projects/studio-pierrot-bi') || html.includes('projects/inbound-japan-bi') || html.includes('project.html')) {
            errors.push(`HTML ${file}: Contains stale reference to retired BI project`);
        }

        console.log(`  OK: ${file}`);
    });
}

function validateViteConfig() {
    console.log('\nValidating vite.config.js multi-page inputs...');
    const vitePath = path.join(__dirname, 'vite.config.js');
    const viteConfig = fs.readFileSync(vitePath, 'utf8');

    htmlPages.forEach((file) => {
        if (!viteConfig.includes(file)) {
            errors.push(`vite.config.js: Missing rollupOptions.input entry for ${file}`);
        } else {
            console.log(`  OK: Entry registered for ${file}`);
        }
    });
}

function validateAssetsAndScripts() {
    console.log('\nValidating JS modules & public assets...');
    const requiredFiles = [
        'src/main.js',
        'src/remarks-parser.js',
        'src/bulk-runner.js',
        'public/favicon.svg',
        'public/og-image.png'
    ];

    requiredFiles.forEach((file) => {
        const filePath = path.join(__dirname, file);
        if (!fs.existsSync(filePath)) {
            errors.push(`Missing required file: ${file}`);
        } else {
            console.log(`  OK: ${file}`);
        }
    });

    const mainJs = fs.readFileSync(path.join(__dirname, 'src/main.js'), 'utf8');
    if (mainJs.includes('data-case-study-link')) {
        errors.push('src/main.js: Still contains duplicate case-study button injector');
    }
}

validateCSS();
validateHTML();
validateViteConfig();
validateAssetsAndScripts();

console.log('\n' + '='.repeat(60));
console.log('QA Report Summary');
console.log('='.repeat(60));

if (errors.length === 0 && warnings.length === 0) {
    console.log('All checks passed!');
} else {
    if (errors.length > 0) {
        console.log(`\nErrors (${errors.length}):`);
        errors.forEach((err, i) => console.log(`  ${i + 1}. ${err}`));
    }
    if (warnings.length > 0) {
        console.log(`\nWarnings (${warnings.length}):`);
        warnings.forEach((warn, i) => console.log(`  ${i + 1}. ${warn}`));
    }
    if (errors.length > 0) process.exit(1);
}
