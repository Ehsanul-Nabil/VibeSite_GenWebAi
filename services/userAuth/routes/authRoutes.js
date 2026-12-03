
// import { Router } from "express";

// import {
//   // login,
//   logout,
//   me,
//   register,
//   verifyEmail,
//   googleAuth,
//   resendOtp,
//   sendLoginOtp,
//   verifyLoginOtp
// } from "../controllers/authController.js";

// import { authMiddleware } from "../authMiddleware/authMiddleware.js";

// const authRouter = Router();

// authRouter.post("/register", register);
// authRouter.get('/verify-email', verifyEmail)
// // authRouter.post("/login", login);
// authRouter.post("/google", googleAuth);
// authRouter.post("/logout", logout);
// authRouter.get("/me", authMiddleware, me);

// // Otp 

// authRouter.post("/resend-otp", resendOtp);
// authRouter.post('/send-login-otp', sendLoginOtp)
// authRouter.post('/verify-login-otp', verifyLoginOtp)



// export default authRouter;



import { Router } from "express";
import {
  logout,
  me,
  register,
  verifyEmail,
  googleAuth,
  resendOtp,
  sendLoginOtp,
  verifyLoginOtp,
  updateProfile,
  changePassword,
  sendResetPasswordOtp,
  resetPassword,
} from "../controllers/authController.js";
import { authMiddleware } from "../authMiddleware/authMiddleware.js";

const authRouter = Router();

authRouter.post("/register", register);
authRouter.get("/verify-email", verifyEmail);
authRouter.post("/google", googleAuth);
authRouter.post("/logout", logout);
authRouter.get("/me", authMiddleware, me);

// Authenticated Profile & Password
authRouter.patch("/profile", authMiddleware, updateProfile);
authRouter.put("/change-password", authMiddleware, changePassword);

// OTP Login
authRouter.post("/resend-otp", resendOtp);
authRouter.post("/send-login-otp", sendLoginOtp);
authRouter.post("/verify-login-otp", verifyLoginOtp);

// Reset Password via OTP
authRouter.post("/send-reset-otp", sendResetPasswordOtp);
authRouter.post("/reset-password", resetPassword);

export default authRouter;