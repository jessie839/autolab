const mongoose = require("mongoose");

mongoose.connect("mongodb://127.0.0.1:27017/Test")
    .then(() => console.log("MongoDB connected"))
    .catch((err) => console.log("MongoDB connection failed:", err));

const LoginSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    password: { type: String, required: true },
    registrationDate: { type: Date, default: Date.now }
});

const collection = mongoose.model("Collection1", LoginSchema);

module.exports = collection;