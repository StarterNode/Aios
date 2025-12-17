/**
 * AIOS Auth Routes
 *
 * This file re-exports the modular auth router.
 * All auth logic is now in /server/auth/ modules.
 */

const authRouter = require('../auth');

module.exports = authRouter;
