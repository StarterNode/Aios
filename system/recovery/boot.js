#!/usr/bin/env node
/**
 * AIOS Recovery Mode
 *
 * Boots into a minimal terminal environment with access to all system code.
 * Run with: npm run recovery
 *
 * This provides:
 * - Direct access to system folder
 * - PocketBase management
 * - Server diagnostics
 * - Emergency repairs
 */

const readline = require('readline');
const path = require('path');
const fs = require('fs');
const { spawn, exec } = require('child_process');

// Paths
const AIOS_ROOT = path.resolve(__dirname, '../..');
const SYSTEM_DIR = path.resolve(__dirname, '..');
const POCKETBASE_DIR = path.join(AIOS_ROOT, 'pocketbase');

// ANSI Colors
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

// Print colored text
function print(text, color = 'reset') {
  console.log(`${colors[color]}${text}${colors.reset}`);
}

// Print banner
function printBanner() {
  console.log('');
  print('  ╔═══════════════════════════════════════════════════════╗', 'cyan');
  print('  ║                                                       ║', 'cyan');
  print('  ║              AIOS RECOVERY MODE                       ║', 'cyan');
  print('  ║                 by StarterNode                        ║', 'cyan');
  print('  ║                                                       ║', 'cyan');
  print('  ╚═══════════════════════════════════════════════════════╝', 'cyan');
  console.log('');
  print('  Type "help" for available commands', 'dim');
  console.log('');
}

// Available commands
const commands = {
  help: {
    description: 'Show this help message',
    action: () => {
      print('\n  Available Commands:', 'bright');
      print('  ─────────────────────────────────────────', 'dim');
      Object.entries(commands).forEach(([name, cmd]) => {
        print(`  ${name.padEnd(15)} ${colors.dim}${cmd.description}${colors.reset}`);
      });
      console.log('');
    }
  },

  status: {
    description: 'Show system status',
    action: async () => {
      print('\n  System Status:', 'bright');
      print('  ─────────────────────────────────────────', 'dim');
      print(`  AIOS Root:     ${AIOS_ROOT}`, 'cyan');
      print(`  System Dir:    ${SYSTEM_DIR}`, 'cyan');

      // Check PocketBase
      const pbExists = fs.existsSync(path.join(POCKETBASE_DIR, 'pocketbase'));
      print(`  PocketBase:    ${pbExists ? 'Found' : 'Missing'}`, pbExists ? 'green' : 'red');

      // Check data
      const pbData = path.join(POCKETBASE_DIR, 'pb_data');
      const hasData = fs.existsSync(pbData) && fs.readdirSync(pbData).length > 0;
      print(`  Database:      ${hasData ? 'Has data' : 'Empty'}`, hasData ? 'green' : 'yellow');

      console.log('');
    }
  },

  'clear-db': {
    description: 'Clear PocketBase database (fresh start)',
    action: async () => {
      print('\n  WARNING: This will delete all user data!', 'red');
      print('  Type "yes" to confirm:', 'yellow');

      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
      });

      return new Promise((resolve) => {
        rl.question('  > ', (answer) => {
          rl.close();
          if (answer.toLowerCase() === 'yes') {
            const pbData = path.join(POCKETBASE_DIR, 'pb_data');
            if (fs.existsSync(pbData)) {
              fs.rmSync(pbData, { recursive: true, force: true });
              fs.mkdirSync(pbData);
              print('  Database cleared!', 'green');
            }
          } else {
            print('  Cancelled.', 'dim');
          }
          console.log('');
          resolve();
        });
      });
    }
  },

  'clear-session': {
    description: 'Clear Electron session data',
    action: () => {
      const sessionPath = path.join(
        process.env.HOME || process.env.USERPROFILE,
        '.config/aios/aios-session.json'
      );
      if (fs.existsSync(sessionPath)) {
        fs.unlinkSync(sessionPath);
        print('  Session cleared!', 'green');
      } else {
        print('  No session file found.', 'dim');
      }
      console.log('');
    }
  },

  'start-pb': {
    description: 'Start PocketBase server',
    action: () => {
      const pbPath = path.join(POCKETBASE_DIR, 'pocketbase');
      const pbData = path.join(POCKETBASE_DIR, 'pb_data');

      print('  Starting PocketBase on port 8090...', 'yellow');

      const pb = spawn(pbPath, ['serve', '--http=0.0.0.0:8090', `--dir=${pbData}`], {
        stdio: 'inherit'
      });

      pb.on('error', (err) => {
        print(`  Error: ${err.message}`, 'red');
      });
    }
  },

  'start-server': {
    description: 'Start Express server only',
    action: () => {
      const serverPath = path.join(SYSTEM_DIR, 'server/os.js');

      print('  Starting Express server on port 8080...', 'yellow');

      const server = spawn('node', [serverPath], {
        cwd: AIOS_ROOT,
        stdio: 'inherit',
        env: { ...process.env, PORT: 8080 }
      });

      server.on('error', (err) => {
        print(`  Error: ${err.message}`, 'red');
      });
    }
  },

  ls: {
    description: 'List system folder contents',
    action: () => {
      print('\n  System Folder Contents:', 'bright');
      print('  ─────────────────────────────────────────', 'dim');

      const items = fs.readdirSync(SYSTEM_DIR);
      items.forEach(item => {
        const stat = fs.statSync(path.join(SYSTEM_DIR, item));
        const type = stat.isDirectory() ? '[DIR] ' : '      ';
        print(`  ${type}${item}`, stat.isDirectory() ? 'cyan' : 'reset');
      });
      console.log('');
    }
  },

  exit: {
    description: 'Exit recovery mode',
    action: () => {
      print('\n  Exiting recovery mode...', 'dim');
      process.exit(0);
    }
  }
};

// Main REPL
async function main() {
  printBanner();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: `${colors.green}recovery>${colors.reset} `
  });

  rl.prompt();

  rl.on('line', async (line) => {
    const cmd = line.trim().toLowerCase();

    if (cmd && commands[cmd]) {
      await commands[cmd].action();
    } else if (cmd) {
      print(`  Unknown command: ${cmd}. Type "help" for available commands.`, 'red');
      console.log('');
    }

    rl.prompt();
  });

  rl.on('close', () => {
    process.exit(0);
  });
}

main();
