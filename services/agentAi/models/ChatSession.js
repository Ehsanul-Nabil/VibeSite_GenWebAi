// import mongoose from "mongoose";

// const messageSchema = new mongoose.Schema(
//   {
//     role: { 
//         type: String, 
//         enum: ["user", "assistant", "system"], 
//         required: true 
//     },
//     content: { 
//         type: String, 
//         required: true 
//     },
//     imageUrl: { 
//         type: String, 
//         default: "" 
//     },
//     createdAt: { 
//         type: Date, 
//         default: Date.now 
//     },
//   },
//   { _id: false }
// );

// const chatSessionSchema = new mongoose.Schema(
//   {
//     userId: {
//      type: mongoose.Schema.Types.ObjectId, required: true, 
//      index: true 
//     },
//     agentId: { 
//         type: String, default: "global", 
//         index: true 
//     },
//     threadId: { 
//         type: String, 
//         required: true, 
//         unique: true, 
//         index: true 
//     },
//     title: { 
//         type: String, 
//         default: "New Chat" 
//     },
//     messages: [messageSchema],
//   },
//   { timestamps: true }
// );

// export default mongoose.model("ChatSession", chatSessionSchema);