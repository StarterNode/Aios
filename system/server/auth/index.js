/**
 * AIOS Auth - Main Router
 *
 * Combines all auth sub-modules into a single router.
 * Each module handles a specific area of authentication.
 */

const express = require('express');
const router = express.Router();

// Import sub-modules
const registerRoutes = require('./register');
const loginRoutes = require('./login');
const verifyRoutes = require('./verify');
const lockRoutes = require('./lock');
const pinRoutes = require('./pin');
const systemRoutes = require('./system');
const userRoutes = require('./user');

// Mount sub-routes
router.use('/register', registerRoutes);   // POST /api/auth/register
router.use('/login', loginRoutes);         // POST /api/auth/login
router.use('/verify', verifyRoutes);       // /api/auth/verify/*
router.use('/', lockRoutes);               // /api/auth/verify-pin, verify-password, verify-unlock
router.use('/pin', pinRoutes);             // /api/auth/pin/*
router.use('/system', systemRoutes);       // /api/auth/system/*
router.use('/', userRoutes);               // /api/auth/me/:userId, /profile/:userId, /status/:userId

module.exports = router;
