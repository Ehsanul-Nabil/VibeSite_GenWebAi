// import mongoose, { Schema } from 'mongoose'
// import bcrypt from 'bcrypt'

// const UserSchema = new Schema({
//     name: { 
//         type: String,
//          required: true 
//         },
//     email:{ 
//         type: String,
//         required: true, 
//         unique: true, 
//         lowercase: true, 
//         trim: true 
//     },
//     password: { 
//         type: String, 
//         // required: true 
//     },
//     avatar: {
//         type: String,
//         default: ""
//     },
//     credits:{
//         type:Number,
//         default:500,
//         min:0
//     },
//     active: {
//         type: Boolean,
//         default: false
//     },
//     plan:{
//         type:String,
//         enum:["free","pro","enterprise"],
//         default:"free"
//     },

// },{timestamps: true})

// // Hash password before saving
// UserSchema.pre('save', async function(){
//     if(!this.isModified('password')) return;
//     const salt = await bcrypt.genSalt(10)
//     this.password = await bcrypt.hash(this.password, salt)
// })

// // Compare password method
// UserSchema.methods.comparePassword = async function (password) {
//     return bcrypt.compare(password, this.password)
// }

// export const User = mongoose.model('User', UserSchema)




import mongoose, { Schema } from 'mongoose'
import bcrypt from 'bcrypt'

const UserSchema = new Schema({
    name: { 
        type: String,
        required: true 
    },
    email: { 
        type: String,
        required: true, 
        unique: true, 
        lowercase: true, 
        trim: true 
    },
    password: { 
        type: String, 
        // required: true 
    },
    role: {
        type: String,
        enum: ["user", "seller", "admin"],
        default: "user"
    },
    avatar: {
        type: String,
        default: ""
    },
    credits: {
        type: Number,
        default: 500,
        min: 0
    },
    active: {
        type: Boolean,
        default: false
    },
    plan: {
        type: String,
        enum: ["free", "pro", "enterprise"],
        default: "free"
    },
}, { timestamps: true })

// Hash password before saving
UserSchema.pre('save', async function() {
    if (!this.isModified('password')) return;
    const salt = await bcrypt.genSalt(10)
    this.password = await bcrypt.hash(this.password, salt)
})

// Compare password method
UserSchema.methods.comparePassword = async function (password) {
    return bcrypt.compare(password, this.password)
}

export const User = mongoose.model('User', UserSchema)