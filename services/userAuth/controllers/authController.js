
import { User } from "../models/User.js";
import jwt from 'jsonwebtoken';
import {redisClient as redis} from '../config/redis.js' // or redisClient according to your export
import crypto from 'crypto'
import { sendVerificationEmail } from '../utils/sendEmail.js'
import { sendOtpEmail } from "../utils/sendOTP.js";

const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret"

// Helper to set cookie
const setSessionCookie = (res, payload)=>{
    const token = jwt.sign(payload, JWT_SECRET, {expiresIn: "30d"})
    const isProduction = process.env.NODE_ENV === "production";
    res.cookie('token', token, {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax", // "none" for production cross-domain, "lax" for local dev
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
        path: "/",
    })
}

export async function register(req, res) {
    try {
        console.log("inside the register ")
        const { name, email, password } = req.body

        if (!name || !email || !password) {
            return res.status(400).json({ error: "Name, email, and password are required" })
        }

        const trimmedEmail = email.toLowerCase().trim()
        const existing = await User.findOne({ email: trimmedEmail })
        
        if (existing) {
            return res.status(400).json({ error: "An account with this email already exists" })
        }

        // 1. Create user with active: false (default in schema)
        const user = await User.create({
            name,
            email: trimmedEmail,
            password,
            role: "user"
        })

        // 2. Generate random verification token
        const token = crypto.randomBytes(32).toString('hex')

        // 3. Store in Redis for 24 hours (86400 seconds)
        // await redis.set(`verify:${token}`, trimmedEmail, "EX", 86400)
        await redis.set(`verify:${token}`, trimmedEmail, { EX: 86400 });

        // 4. Send verification email link
        await sendVerificationEmail(trimmedEmail, token)

        // 5. Respond with instructions to check email (No session cookie set here)
        return res.status(201).json({
            success: true,
            message: "Registration successful! Please check your email to verify your account."
        })
    } catch (error) {
        console.error("Register Error:", error)
        return res.status(500).json({ error: "Registration failed" })
    }
}

export async function verifyEmail(req, res) {
    try {
        const { token } = req.query

        if (!token) {
            return res.status(400).json({ error: "Invalid or missing token" })
        }

        // 1 -> Look up token in Redis
        const email = await redis.get(`verify:${token}`)

        if (!email) {
            return res.status(400).json({ error: "Verification token is invalid or has expired" })
        }

        // 2 -> Set active: true in MongoDB
        const user = await User.findOneAndUpdate(
            { email },
            { active: true },
            { new: true }
        )

        if (!user) {
            return res.status(404).json({ error: "User not found" })
        }

        // 3. Delete used token from Redis
        await redis.del(`verify:${token}`)

        // 4. Redirect to Frontend login page/modal
        const frontendLoginUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}?verified=true`
        return res.redirect(frontendLoginUrl)

    } catch (error) {
        console.error("Verify Email Error:", error)
        return res.status(500).json({ error: "Email verification failed" })
    }
}

export async function sendLoginOtp(req, res) {
    // console.log('dfkjlkfjkljdfioufiofjijj')
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" })
    }

    const trimmedEmail = email.toLowerCase().trim()
    const user = await User.findOne({ email: trimmedEmail })

    if (!user.active) {
      return res.status(403).json({
        error: "Please verify your email to activate your account before resetting your password.",
      });
    }

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: "Invalid email or password" })
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString()

    // Store OTP in Redis for 300 seconds (5 mins)
    // await redis.set(`otp:${trimmedEmail}`, otp, "EX", 300)
    await redis.set(`otp:${trimmedEmail}`, otp, { EX: 300 });

    // Send email to user
    await sendOtpEmail(trimmedEmail, otp)

    return res.json({ 
      success: true, 
      message: "OTP sent to your email address" 
    })
  } catch (error) {
    console.error("sendLoginOtp Error:", error)
    return res.status(500).json({ error: "Failed to send OTP" })
  }
}

export async function verifyLoginOtp(req, res) {
    try {
        const { email, otp } = req.body

        if (!email || !otp) {
            return res.status(400).json({ error: "Email and OTP are required" })
        }

        const trimmedEmail = email.toLowerCase().trim()

        // Fetch cached OTP from Redis
        const cachedOtp = await redis.get(`otp:${trimmedEmail}`)

        if (!cachedOtp) {
            return res.status(400).json({ error: "OTP not found or has expired" })
        }

        if (cachedOtp !== otp.toString().trim()) {
            return res.status(400).json({ error: "Incorrect OTP code" })
        }

        // OTP is valid -> delete from Redis immediately so it cannot be reused
        await redis.del(`otp:${trimmedEmail}`)

        const user = await User.findOne({ email: trimmedEmail })
        if (!user) {
            return res.status(404).json({ error: "User not found" })
        }

        const role = user.role || "us"

        // Set session cookie / JWT
        setSessionCookie(res, {
            userId: user._id.toString(),
            email: user.email,
            role,
        })

       return res.json({
        success: true,
        user: {
            _id: user._id,
            name: user.name,
            email: user.email,
            role,
            avatar: user.avatar || "",
            credits: user.credits,
            plan: user.plan,
        }
        });
    } catch (error) {
        console.error("verifyLoginOtp Error:", error)
        return res.status(500).json({ error: "OTP verification failed" })
    }
}

export async function resendOtp(req, res) {
    try {
        const { email } = req.body

        if (!email) {
            return res.status(400).json({ error: "Email is required to resend OTP" })
        }

        const trimmedEmail = email.toLowerCase().trim()
        const user = await User.findOne({ email: trimmedEmail })

        if (!user) {
            return res.status(404).json({ error: "User not found" })
        }

        // Generate a new 6-digit OTP
        const newOtp = Math.floor(100000 + Math.random() * 900000).toString()

        // Overwrite existing key in Redis and reset expiration to 300 seconds
        await redis.set(`otp:${trimmedEmail}`, newOtp, "EX", 300)

        // TODO: Send new OTP via Nodemailer / SendGrid / Console log
        console.log(`[RESENT NEW OTP TO ${trimmedEmail}]: ${newOtp}`)

        return res.json({ 
            success: true, 
            message: "A new OTP code has been sent to your email" 
        })
    } catch (error) {
        console.error("resendOtp Error:", error)
        return res.status(500).json({ error: "Failed to resend OTP" })
    }
}

export async function googleAuth(req, res) {
    const { name, email, avatar } = req.body;

    if (!email) {
        res.status(400).json({ error: "Email is required" });
        return;
    }

    const trimmedEmail = email.toLowerCase().trim();

    // Find existing user or register a new one without password
    let user = await User.findOne({ email: trimmedEmail });

    if (!user) {
        user = await User.create({
            name: name || "Google User",
            email: trimmedEmail,
            role: "user",
            avatar: avatar || "",
            // password is left undefined since it is no longer required
        });
    } else if (avatar && !user.avatar) {
        // Optional: Update avatar if missing on existing user
        user.avatar = avatar;
        await user.save();
    }

    const role = user.role || "user";

    setSessionCookie(res, {
        userId: user._id.toString(),
        email: user.email,
        role,
    });

    res.json({
        user: {
            _id: user._id,
            name: user.name,
            email: user.email,
            role,
            avatar: user.avatar,
            credits: user.credits
        }
    });
}

export async function logout(_req, res){
    const isProduction = process.env.NODE_ENV === "production";
    res.cookie("token", "", {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax", // "none" for production cross-domain, "lax" for local dev
        maxAge: 0,
        path: "/",
    })
    res.json({success: true})
}

export async function me(req, res){
    if (!req.user) {
        res.status(401).json({error: "Not authenticated"})
        return;
    }

    const user = await User.findById(req.user.userId).select("-password");
    console.log(user)
    if(!user){
        res.status(404).json({ error: "User not found" });
        return;
    }
    res.json({user})
}




// Add to authController.js

const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

const isStrongPassword = (password) =>
  typeof password === "string" && STRONG_PASSWORD_REGEX.test(password);

// 1. Update username and/or Cloudinary avatar URL (authenticated)
export async function updateProfile(req, res) {
  try {
    if (!req.user?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const { name, avatar } = req.body;
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (trimmedName.length < 2) {
        return res.status(400).json({ error: "Name must be at least 2 characters" });
      }
      user.name = trimmedName;
    }

    if (avatar !== undefined) {
      const trimmedAvatar = String(avatar).trim();
      if (trimmedAvatar && !trimmedAvatar.startsWith("https://")) {
        return res.status(400).json({ error: "Avatar must be a valid HTTPS URL" });
      }
      user.avatar = trimmedAvatar;
    }

    await user.save();

    return res.json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        credits: user.credits,
        plan: user.plan,
      },
    });
  } catch (error) {
    console.error("updateProfile Error:", error);
    return res.status(500).json({ error: "Failed to update profile" });
  }
}

// 2. Change password while logged in (authenticated)
export async function changePassword(req, res) {
  try {
    if (!req.user?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!newPassword || !confirmPassword) {
      return res.status(400).json({ error: "New password and confirm password are required" });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: "New password and confirm password do not match" });
    }

    if (!isStrongPassword(newPassword)) {
      return res.status(400).json({
        error:
          "Password must be at least 8 characters and include uppercase, lowercase, number, and special character",
      });
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // If user already has a password, verify currentPassword
    if (user.password) {
      if (!currentPassword) {
        return res.status(400).json({ error: "Current password is required" });
      }
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(401).json({ error: "Current password is incorrect" });
      }
      if (currentPassword === newPassword) {
        return res.status(400).json({ error: "New password must be different from current password" });
      }
    }

    user.password = newPassword;
    await user.save(); // UserSchema pre('save') hashes password

    return res.json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (error) {
    console.error("changePassword Error:", error);
    return res.status(500).json({ error: "Failed to update password" });
  }
}

// 3. Send password reset OTP to email (unauthenticated / forgot password)
export async function sendResetPasswordOtp(req, res) {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    const trimmedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: trimmedEmail });

    if (!user) {
      return res.status(404).json({ error: "No account found with this email" });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    // await redis.set(`reset-otp:${trimmedEmail}`, otp, "EX", 300);
    await redis.set(`reset-otp:${trimmedEmail}`, otp, { EX: 300 });
    await sendOtpEmail(trimmedEmail, otp);

    return res.json({
      success: true,
      message: "Password reset OTP sent to your email",
    });
  } catch (error) {
    console.error("sendResetPasswordOtp Error:", error);
    return res.status(500).json({ error: "Failed to send password reset OTP" });
  }
}

// 4. Verify OTP & reset password (unauthenticated / forgot password)
export async function resetPassword(req, res) {
  try {
    const { email, otp, newPassword, confirmPassword } = req.body;

    if (!email || !otp || !newPassword || !confirmPassword) {
      return res.status(400).json({
        error: "Email, OTP, new password, and confirm password are required",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: "Passwords do not match" });
    }

    if (!isStrongPassword(newPassword)) {
      return res.status(400).json({
        error:
          "Password must be at least 8 characters and include uppercase, lowercase, number, and special character",
      });
    }

    const trimmedEmail = email.toLowerCase().trim();
    const cachedOtp = await redis.get(`reset-otp:${trimmedEmail}`);

    if (!cachedOtp) {
      return res.status(400).json({ error: "Reset OTP has expired or is invalid" });
    }

    if (cachedOtp !== otp.toString().trim()) {
      return res.status(400).json({ error: "Incorrect OTP code" });
    }

    const user = await User.findOne({ email: trimmedEmail });
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    user.password = newPassword;
    await user.save();
    await redis.del(`reset-otp:${trimmedEmail}`);

    return res.json({
      success: true,
      message: "Password reset successful. You can now log in with your new password.",
    });
  } catch (error) {
    console.error("resetPassword Error:", error);
    return res.status(500).json({ error: "Failed to reset password" });
  }
}