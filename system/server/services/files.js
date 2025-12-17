/**
 * AIOS File System Service
 *
 * Provides filesystem operations for the File Explorer app.
 * Sandboxed to user's home directory based on role.
 */

const fs = require('fs');
const path = require('path');

const AIOS_ROOT = path.resolve(__dirname, '../../..');
const AIOS_HOME = path.join(AIOS_ROOT, 'aios');

/**
 * Get user's home directory based on role
 */
function getUserHome(user) {
  if (user.role === 'admin') {
    return path.join(AIOS_ROOT, 'aios', user.preferredName || user.name);
  } else {
    return path.join(AIOS_ROOT, 'aios', 'tenants', user.id);
  }
}

/**
 * Get admin home directory (single-user OS mode)
 * Uses the first user folder in aios/ or creates a default 'Home' folder
 */
function getAdminHome() {
  // Find the first user folder in aios/ (skip system folders)
  if (fs.existsSync(AIOS_HOME)) {
    const items = fs.readdirSync(AIOS_HOME);
    for (const item of items) {
      const itemPath = path.join(AIOS_HOME, item);
      const stats = fs.statSync(itemPath);
      if (stats.isDirectory() && !item.startsWith('.') && item !== 'tenants') {
        return itemPath;
      }
    }
  }
  // Fallback to default Home folder
  const defaultHome = path.join(AIOS_HOME, 'Home');
  if (!fs.existsSync(defaultHome)) {
    fs.mkdirSync(defaultHome, { recursive: true });
    fs.mkdirSync(path.join(defaultHome, 'Documents'), { recursive: true });
    fs.mkdirSync(path.join(defaultHome, 'Downloads'), { recursive: true });
    fs.mkdirSync(path.join(defaultHome, 'Projects'), { recursive: true });
  }
  return defaultHome;
}

/**
 * Validate path for admin (single-user OS mode)
 */
function validateAdminPath(requestedPath) {
  const adminHome = getAdminHome();

  // Handle root path case - empty, '/', or '.' should map to adminHome
  if (!requestedPath || requestedPath === '/' || requestedPath === '.') {
    return adminHome;
  }

  // Remove leading slash if present (paths are relative to adminHome)
  const cleanPath = requestedPath.startsWith('/') ? requestedPath.slice(1) : requestedPath;

  const resolvedPath = path.resolve(adminHome, cleanPath);
  if (!resolvedPath.startsWith(adminHome)) {
    throw new Error('Access denied: Path outside home directory');
  }
  return resolvedPath;
}

/**
 * Ensure path is within user's sandbox
 */
function validatePath(userHome, requestedPath) {
  const resolvedPath = path.resolve(userHome, requestedPath || '');
  if (!resolvedPath.startsWith(userHome)) {
    throw new Error('Access denied: Path outside user directory');
  }
  return resolvedPath;
}

/**
 * List directory contents
 */
async function listDirectory(user, relativePath = '') {
  const userHome = getUserHome(user);
  const fullPath = validatePath(userHome, relativePath);

  // Create home directory if it doesn't exist
  if (!fs.existsSync(userHome)) {
    fs.mkdirSync(userHome, { recursive: true });
    // Create default folders
    fs.mkdirSync(path.join(userHome, 'Documents'), { recursive: true });
    fs.mkdirSync(path.join(userHome, 'Downloads'), { recursive: true });
    fs.mkdirSync(path.join(userHome, 'Projects'), { recursive: true });
  }

  if (!fs.existsSync(fullPath)) {
    throw new Error('Directory not found');
  }

  const stats = fs.statSync(fullPath);
  if (!stats.isDirectory()) {
    throw new Error('Not a directory');
  }

  const items = fs.readdirSync(fullPath);
  const result = [];

  for (const item of items) {
    const itemPath = path.join(fullPath, item);
    try {
      const itemStats = fs.statSync(itemPath);
      result.push({
        name: item,
        path: path.relative(userHome, itemPath),
        isDirectory: itemStats.isDirectory(),
        size: itemStats.size,
        modified: itemStats.mtime,
        created: itemStats.birthtime
      });
    } catch (err) {
      // Skip items we can't stat
    }
  }

  // Sort: directories first, then alphabetically
  result.sort((a, b) => {
    if (a.isDirectory && !b.isDirectory) return -1;
    if (!a.isDirectory && b.isDirectory) return 1;
    return a.name.localeCompare(b.name);
  });

  return {
    path: path.relative(userHome, fullPath) || '/',
    items: result,
    parent: fullPath === userHome ? null : path.relative(userHome, path.dirname(fullPath)) || '/'
  };
}

/**
 * Read file contents
 */
async function readFile(user, relativePath) {
  const userHome = getUserHome(user);
  const fullPath = validatePath(userHome, relativePath);

  if (!fs.existsSync(fullPath)) {
    throw new Error('File not found');
  }

  const stats = fs.statSync(fullPath);
  if (stats.isDirectory()) {
    throw new Error('Cannot read directory as file');
  }

  // Check file size (limit to 1MB for text preview)
  if (stats.size > 1024 * 1024) {
    throw new Error('File too large to preview');
  }

  const content = fs.readFileSync(fullPath, 'utf8');
  return {
    name: path.basename(fullPath),
    path: relativePath,
    content: content,
    size: stats.size
  };
}

/**
 * Create directory
 */
async function createDirectory(user, relativePath) {
  const userHome = getUserHome(user);
  const fullPath = validatePath(userHome, relativePath);

  if (fs.existsSync(fullPath)) {
    throw new Error('Directory already exists');
  }

  fs.mkdirSync(fullPath, { recursive: true });
  return { success: true, path: relativePath };
}

/**
 * Create/write file
 */
async function writeFile(user, relativePath, content) {
  const userHome = getUserHome(user);
  const fullPath = validatePath(userHome, relativePath);

  // Ensure parent directory exists
  const parentDir = path.dirname(fullPath);
  if (!fs.existsSync(parentDir)) {
    fs.mkdirSync(parentDir, { recursive: true });
  }

  fs.writeFileSync(fullPath, content, 'utf8');
  return { success: true, path: relativePath };
}

/**
 * Delete file or directory
 */
async function deleteItem(user, relativePath) {
  const userHome = getUserHome(user);
  const fullPath = validatePath(userHome, relativePath);

  if (!fs.existsSync(fullPath)) {
    throw new Error('Item not found');
  }

  const stats = fs.statSync(fullPath);
  if (stats.isDirectory()) {
    fs.rmSync(fullPath, { recursive: true, force: true });
  } else {
    fs.unlinkSync(fullPath);
  }

  return { success: true };
}

/**
 * Rename/move file or directory
 */
async function renameItem(user, oldPath, newPath) {
  const userHome = getUserHome(user);
  const fullOldPath = validatePath(userHome, oldPath);
  const fullNewPath = validatePath(userHome, newPath);

  if (!fs.existsSync(fullOldPath)) {
    throw new Error('Item not found');
  }

  if (fs.existsSync(fullNewPath)) {
    throw new Error('Destination already exists');
  }

  fs.renameSync(fullOldPath, fullNewPath);
  return { success: true, path: newPath };
}

/**
 * Get file/directory info
 */
async function getInfo(user, relativePath) {
  const userHome = getUserHome(user);
  const fullPath = validatePath(userHome, relativePath || '');

  if (!fs.existsSync(fullPath)) {
    throw new Error('Item not found');
  }

  const stats = fs.statSync(fullPath);
  return {
    name: path.basename(fullPath) || user.preferredName || 'Home',
    path: relativePath || '/',
    isDirectory: stats.isDirectory(),
    size: stats.size,
    modified: stats.mtime,
    created: stats.birthtime
  };
}

// ============================================
// ADMIN FUNCTIONS (Single-User OS Mode)
// ============================================

/**
 * List directory for admin (no user required)
 */
async function listDirectoryAdmin(relativePath = '') {
  const adminHome = getAdminHome();
  const fullPath = validateAdminPath(relativePath);

  if (!fs.existsSync(fullPath)) {
    throw new Error('Directory not found');
  }

  const stats = fs.statSync(fullPath);
  if (!stats.isDirectory()) {
    throw new Error('Not a directory');
  }

  const items = fs.readdirSync(fullPath);
  const result = [];

  for (const item of items) {
    const itemPath = path.join(fullPath, item);
    try {
      const itemStats = fs.statSync(itemPath);
      result.push({
        name: item,
        path: path.relative(adminHome, itemPath),
        isDirectory: itemStats.isDirectory(),
        size: itemStats.size,
        modified: itemStats.mtime,
        created: itemStats.birthtime
      });
    } catch (err) {
      // Skip items we can't stat
    }
  }

  // Sort: directories first, then alphabetically
  result.sort((a, b) => {
    if (a.isDirectory && !b.isDirectory) return -1;
    if (!a.isDirectory && b.isDirectory) return 1;
    return a.name.localeCompare(b.name);
  });

  return {
    path: path.relative(adminHome, fullPath) || '/',
    items: result,
    parent: fullPath === adminHome ? null : path.relative(adminHome, path.dirname(fullPath)) || '/'
  };
}

/**
 * Read file for admin
 */
async function readFileAdmin(relativePath) {
  const fullPath = validateAdminPath(relativePath);

  if (!fs.existsSync(fullPath)) {
    throw new Error('File not found');
  }

  const stats = fs.statSync(fullPath);
  if (stats.isDirectory()) {
    throw new Error('Cannot read directory as file');
  }

  if (stats.size > 1024 * 1024) {
    throw new Error('File too large to preview');
  }

  const content = fs.readFileSync(fullPath, 'utf8');
  return {
    name: path.basename(fullPath),
    path: relativePath,
    content: content,
    size: stats.size
  };
}

/**
 * Create directory for admin
 */
async function createDirectoryAdmin(relativePath) {
  const fullPath = validateAdminPath(relativePath);

  if (fs.existsSync(fullPath)) {
    throw new Error('Directory already exists');
  }

  fs.mkdirSync(fullPath, { recursive: true });
  return { success: true, path: relativePath };
}

/**
 * Write file for admin
 */
async function writeFileAdmin(relativePath, content) {
  const fullPath = validateAdminPath(relativePath);

  const parentDir = path.dirname(fullPath);
  if (!fs.existsSync(parentDir)) {
    fs.mkdirSync(parentDir, { recursive: true });
  }

  fs.writeFileSync(fullPath, content, 'utf8');
  return { success: true, path: relativePath };
}

/**
 * Delete item for admin
 */
async function deleteItemAdmin(relativePath) {
  const fullPath = validateAdminPath(relativePath);

  if (!fs.existsSync(fullPath)) {
    throw new Error('Item not found');
  }

  const stats = fs.statSync(fullPath);
  if (stats.isDirectory()) {
    fs.rmSync(fullPath, { recursive: true, force: true });
  } else {
    fs.unlinkSync(fullPath);
  }

  return { success: true };
}

/**
 * Rename item for admin
 */
async function renameItemAdmin(oldPath, newPath) {
  const fullOldPath = validateAdminPath(oldPath);
  const fullNewPath = validateAdminPath(newPath);

  if (!fs.existsSync(fullOldPath)) {
    throw new Error('Item not found');
  }

  if (fs.existsSync(fullNewPath)) {
    throw new Error('Destination already exists');
  }

  fs.renameSync(fullOldPath, fullNewPath);
  return { success: true, path: newPath };
}

/**
 * Get info for admin
 */
async function getInfoAdmin(relativePath) {
  const adminHome = getAdminHome();
  const fullPath = validateAdminPath(relativePath || '');

  if (!fs.existsSync(fullPath)) {
    throw new Error('Item not found');
  }

  const stats = fs.statSync(fullPath);
  return {
    name: path.basename(fullPath) || 'Home',
    path: path.relative(adminHome, fullPath) || '/',
    isDirectory: stats.isDirectory(),
    size: stats.size,
    modified: stats.mtime,
    created: stats.birthtime
  };
}

module.exports = {
  getUserHome,
  listDirectory,
  readFile,
  createDirectory,
  writeFile,
  deleteItem,
  renameItem,
  getInfo,
  // Admin functions (single-user OS mode)
  listDirectoryAdmin,
  readFileAdmin,
  createDirectoryAdmin,
  writeFileAdmin,
  deleteItemAdmin,
  renameItemAdmin,
  getInfoAdmin
};
