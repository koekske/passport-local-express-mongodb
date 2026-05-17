import bcrypt from "bcryptjs";
import User from "../models/user.js";
import speakeasy from "speakeasy";
import qrcode from "qrcode";
import jwt from "jsonwebtoken";

export const register = async (req, res) => {
  try {
    const { email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({
      email: email,
      password: hashedPassword,
      isMFAEnabled: false,
    });
    console.log("New user created:", newUser);
    await newUser.save();
    res.status(201).json({ message: "User registered successfully" });
  } catch (error) {
    res.status(500).json({ error: "Error registering user", message: error });
  }
};

export const login = async (req, res) => {
  console.log("User logged in:", req.user);
  res.status(200).json({
    message: "User logged in successfully",
    email: req.user.email,
    isMFAEnabled: req.user.isMfaActive,
  });
};

export const authStatus = async (req, res) => {
  if (req.user) {
    res.status(200).json({
      message: "User logged in successfully",
      email: req.user.email,
      isMFAEnabled: req.user.isMfaActive,
    });
  } else {
    res.status(401).json({ message: "Unauthorised user" });
  }
};

export const logout = async (req, res) => {
  if (!req.user) return res.status(401).json({ message: "Unauthorised user" });
  req.logout((err) => {
    if (err) return res.status(400).json({ message: "User not logged in" });
    res.status(200).json({ message: "User logged out successfully" });
  });
};

export const setup2FA = async (req, res) => {
  try {
    console.log("The req.user is:", req.user);
    const user = req.user;
    const secret = speakeasy.generateSecret();
    console.log("Generated secret:", secret);
    user.twoFactorSecret = secret.base32;
    user.isMfaActive = true;
    await user.save();
    const otpauthUrl = speakeasy.otpauthURL({
      secret: secret.base32,
      label: `(${user.email})`,
      issuer: "Nielse Liga",
      encoding: "base32",
    });
    const qrImageUrl = await qrcode.toDataURL(otpauthUrl);
    res.status(200).json({
      secret: secret.base32,
      qrCode: qrImageUrl,
    });
  } catch (error) {
    res.status(500).json({ error: "Error setting up 2FA", message: error });
  }
};

export const verify2FA = async (req, res) => {
  const { token } = req.body;
  const user = req.user;
  const verified = speakeasy.totp.verify({
    secret: user.twoFactorSecret,
    encoding: "base32",
    token: token,
  });
  if (verified) {
    const jwtToken = jwt.sign({ email: user.email }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });
    res.status(200).json({ message: "2FA successful", token: jwtToken });
  } else {
    res.status(400).json({ message: "Invalid 2FA token" });
  }
};

export const reset2FA = async (req, res) => {
  try {
    const user = req.user;
    user.twoFactorSecret = "";
    user.isMfaActive = false;
    await user.save();
    res.status(200).json({ message: "2FA reset successful" });
  } catch (error) {
    res.status(500).json({ error: "Error resetting 2FA", message: error });
  }
};
