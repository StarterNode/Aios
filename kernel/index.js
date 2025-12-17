/**
 * AIOS Kernel
 * Entry point for bare metal boot
 * 
 * This is a wrapper that loads the main server
 * with bare-metal specific configuration
 */

const path = require('path');

// Set AIOS_ROOT for bare metal paths
const AIOS_ROOT = process.env.AIOS_ROOT || path.resolve(__dirname, '..');
process.env.AIOS_ROOT = AIOS_ROOT;

// Load environment from config if .env doesn't exist
const fs = require('fs');
const envPath = path.join(AIOS_ROOT, '.env');
const confPath = path.join(AIOS_ROOT, 'config', 'aios.conf');

if (!fs.existsSync(envPath) && fs.existsSync(confPath)) {
    // Parse aios.conf and set environment variables
    const conf = fs.readFileSync(confPath, 'utf-8');
    conf.split('\n').forEach(line => {
        line = line.trim();
        if (line && !line.startsWith('#')) {
            const [key, ...valueParts] = line.split('=');
            if (key && valueParts.length > 0) {
                process.env[key.trim()] = valueParts.join('=').trim();
            }
        }
    });
}

// Load dotenv if available
try {
    require('dotenv').config({ path: envPath });
} catch (e) {
    // dotenv not required
}

console.log('');
console.log('  ╔═══════════════════════════════════════════╗');
console.log('  ║          AIOS KERNEL STARTING             ║');
console.log('  ╠═══════════════════════════════════════════╣');
console.log(`  ║  Root: ${AIOS_ROOT.substring(0, 30).padEnd(30)} ║`);
console.log(`  ║  Mode: ${(process.env.AIOS_MODE || 'development').padEnd(30)} ║`);
console.log('  ╚═══════════════════════════════════════════╝');
console.log('');

// Load the main server
require('../server/os.js');
