/**
 * Brahman File System Tools
 *
 * Sandboxed file operations within the user's home directory.
 * Used by AI agents to read, write, and manage files.
 */

const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');

// Get AIOS root from environment or default
const AIOS_ROOT = process.env.AIOS_ROOT || '/aios';

/**
 * Resolve and validate path is within allowed root
 * @param {string} requestedPath - Path requested by user/AI
 * @param {string} userHome - User's home directory (e.g., /aios/Matthew)
 */
function safePath(requestedPath, userHome) {
  if (!userHome) {
    throw new Error('User home directory not specified');
  }

  let fullPath;
  if (path.isAbsolute(requestedPath)) {
    fullPath = path.resolve(requestedPath);
  } else {
    // Relative paths are relative to user's home
    fullPath = path.resolve(userHome, requestedPath);
  }

  // Ensure path is within user's home or AIOS system paths
  const allowedRoots = [
    userHome,
    path.join(AIOS_ROOT, 'config'), // Allow reading config
  ];

  const isAllowed = allowedRoots.some(root => fullPath.startsWith(root));
  if (!isAllowed) {
    throw new Error(`Access denied: Path must be within your home directory`);
  }

  return fullPath;
}

/**
 * List directory contents
 */
async function listFiles(dirPath, userHome) {
  const safe = safePath(dirPath, userHome);

  const entries = await fs.readdir(safe, { withFileTypes: true });

  const results = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(safe, entry.name);
    let stats = null;

    try {
      stats = await fs.stat(fullPath);
    } catch (e) {
      // Ignore stat errors (broken symlinks, etc)
    }

    return {
      name: entry.name,
      type: entry.isDirectory() ? 'directory' : entry.isFile() ? 'file' : 'other',
      size: stats?.size || 0,
      modified: stats?.mtime?.toISOString() || null
    };
  }));

  return {
    path: safe,
    entries: results.sort((a, b) => {
      // Directories first, then alphabetical
      if (a.type === 'directory' && b.type !== 'directory') return -1;
      if (a.type !== 'directory' && b.type === 'directory') return 1;
      return a.name.localeCompare(b.name);
    })
  };
}

/**
 * Read file contents
 */
async function readFile(filePath, userHome) {
  const safe = safePath(filePath, userHome);

  const stats = await fs.stat(safe);
  if (!stats.isFile()) {
    throw new Error('Path is not a file');
  }

  // Limit file size to 1MB
  if (stats.size > 1024 * 1024) {
    throw new Error('File too large (max 1MB)');
  }

  const content = await fs.readFile(safe, 'utf8');

  return {
    path: safe,
    size: stats.size,
    content
  };
}

/**
 * Write file contents
 */
async function writeFile(filePath, content, userHome) {
  const safe = safePath(filePath, userHome);

  // Ensure parent directory exists
  const dir = path.dirname(safe);
  await fs.mkdir(dir, { recursive: true });

  // Write file
  await fs.writeFile(safe, content, 'utf8');

  const stats = await fs.stat(safe);

  return {
    path: safe,
    size: stats.size,
    success: true
  };
}

/**
 * Delete file or directory
 */
async function deleteFile(filePath, userHome) {
  const safe = safePath(filePath, userHome);

  const stats = await fs.stat(safe);

  if (stats.isDirectory()) {
    await fs.rmdir(safe, { recursive: true });
  } else {
    await fs.unlink(safe);
  }

  return {
    path: safe,
    success: true
  };
}

/**
 * Get file/directory info
 */
async function fileInfo(filePath, userHome) {
  const safe = safePath(filePath, userHome);

  const stats = await fs.stat(safe);

  return {
    path: safe,
    type: stats.isDirectory() ? 'directory' : stats.isFile() ? 'file' : 'other',
    size: stats.size,
    created: stats.birthtime?.toISOString(),
    modified: stats.mtime?.toISOString(),
    accessed: stats.atime?.toISOString()
  };
}

/**
 * Create directory
 */
async function createDirectory(dirPath, userHome) {
  const safe = safePath(dirPath, userHome);

  await fs.mkdir(safe, { recursive: true });

  return {
    path: safe,
    success: true
  };
}

module.exports = {
  safePath,
  listFiles,
  readFile,
  writeFile,
  deleteFile,
  fileInfo,
  createDirectory,
  AIOS_ROOT
};
