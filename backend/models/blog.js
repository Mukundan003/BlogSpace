
const mongoose = require("mongoose");

const blogSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        content: {
            type: String,
            required: true
        },

        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        category: {
            type: String,
            default: "General"
        },

        cover: {
            type: String,
            default: ""
        },

        status: {
            type: String,
            enum: ["draft", "published"],
            default: "draft"
        },

        tags: [{
            type: String,
            trim: true
        }]
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Blog", blogSchema);
