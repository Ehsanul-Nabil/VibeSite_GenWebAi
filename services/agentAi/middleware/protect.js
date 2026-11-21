// import jwt from "jsonwebtoken"
// import User from "../models/user.model.js"

// const protect=async (req,res,next)=>{
//     try {
//         const token=req.cookies.token
//         if(!token){
//             return res.status(404).json({message:"Unauthorized"})
//         }
//         const decoded=jwt.verify(token,process.env.JWT_SECRET)
//         const user=await User.findById(decoded.userId)
//         if(!user){
//             return res.status(404).json({message:"user not found"})
//         }
//         req.user=user
//         next()
//     } catch (error) {
//         return res.status(500).json({message:`protect error ${error}`})
//     }
// }

// export default protect

import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret";

const protect = (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    req.user = {
      ...decoded,
      _id: decoded.userId,
      userId: decoded.userId,
    };

    next();
  } catch (error) {
    return res.status(401).json({ message: "Session expired or invalid" });
  }
};

export default protect;