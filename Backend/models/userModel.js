const {Schema,model} = require('mongoose');
const userSchema = new Schema({
    name :{  
        type: String,
        required: true
       },
       email:{
        type: String,
        required: true,
        unique :true
       },
       password:{
        type: String,
        required: true
       },
       assistantName:{
        type: String
       },
       assistantImage:{
        type : String
       },
    assistantConfigured: {
        type: Boolean,
        default: false
    },

       history:[{
        command:String,
        date:Date
       }]
    },
 {timestamps : true})
const userModel = model("User",userSchema)
module.exports = userModel