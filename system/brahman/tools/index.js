/**
 * Brahman Tools Index
 *
 * Exports all tool modules for use by AI agents.
 */

const files = require('./files');
const terminal = require('./terminal');
const system = require('./system');
const browser = require('./browser');

module.exports = {
  files,
  terminal,
  system,
  browser
};
