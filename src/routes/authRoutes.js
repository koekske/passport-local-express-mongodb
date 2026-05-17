import { Router } from "express";
import passport from "passport";
import {
  register,
  login,
  authStatus,
  logout,
  setup2FA,
  verify2FA,
  reset2FA,
} from "../controllers/authController.js";
import { isAuthenticated } from "../utils/middleware.js";

const router = Router();

// Registration route
router.post("/register", register);

// Login route
router.post("/login", passport.authenticate("local"), login);

// Auth status route
router.get("/status", authStatus);

// Logout route
router.post("/logout", logout);

// 2FA setup
router.post("/2fa/setup", isAuthenticated, setup2FA);

// Verify route
router.post("/2fa/verify", isAuthenticated, verify2FA);

// Reset route
router.post("/2fa/reset", isAuthenticated, reset2FA);

export default router;
