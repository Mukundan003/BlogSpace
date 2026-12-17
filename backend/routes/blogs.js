
const express = require("express");
const mongoose = require("mongoose");
const Blog = require("../models/blog");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();
const allowedCategories = [
    "Technology",
    "Lifestyle",
    "Education",
    "Programming",
    "Business",
    "General",
    "Other",
    "Web Development",
    "Productivity"
];

const escapeRegex = value =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizeTags = tags => {
    if (!Array.isArray(tags)) return null;

    return tags
        .filter(tag => typeof tag === "string")
        .map(tag => tag.trim())
        .filter(Boolean);
};

const sendMongooseError = (res, error) => {
    if (error.name === "ValidationError") {
        return res.status(400).json({
            message: Object.values(error.errors)[0]?.message || "Invalid blog data"
        });
    }

    return res.status(500).json({
        message: "Server error"
    });
};

// POST: Create a new blog
router.post("/", authMiddleware, async (req, res) => {
    try {
        const { title, content, category, cover, status, tags } = req.body;

        if (typeof title !== "string" || !title.trim() ||
            typeof content !== "string" || !content.trim()) {
            return res.status(400).json({
                message: "Title and content are required"
            });
        }

        if (status !== undefined && !["draft", "published"].includes(status)) {
            return res.status(400).json({
                message: "Status must be draft or published"
            });
        }

        if (category !== undefined && !allowedCategories.includes(category)) {
            return res.status(400).json({
                message: "Invalid category"
            });
        }

        const normalizedTags = normalizeTags(tags === undefined ? [] : tags);

        if (normalizedTags === null) {
            return res.status(400).json({
                message: "Tags must be an array"
            });
        }

        const newBlog = await Blog.create({
            title: title.trim(),
            content: content.trim(),
            category: category || "General",
            cover: cover || "",
            status: status === "published" ? "published" : "draft",
            tags: normalizedTags,
            author: req.user.id
        });

        res.status(201).json({
            message: "Blog created successfully!",
            blog: newBlog
        });

    } catch (error) {
        console.error("Create Blog Error:", error);
        return sendMongooseError(res, error);
    }
});


// PUT: Update an existing blog
router.put("/:id", authMiddleware, async (req, res) => {
    try {
        const { title, content, category, cover, status, tags } = req.body;
        const blogId = req.params.id;

        if (!mongoose.isValidObjectId(blogId)) {
            return res.status(400).json({
                message: "Invalid blog ID"
            });
        }

        const blog = await Blog.findById(blogId);

        if (!blog) {
            return res.status(404).json({
                message: "Blog not found"
            });
        }

        // Only the author can update their blog
        if (blog.author.toString() !== req.user.id) {
            return res.status(403).json({
                message: "You are not authorized to edit this blog"
            });
        }

        if (title !== undefined) {
            if (typeof title !== "string" || !title.trim()) {
                return res.status(400).json({ message: "Title cannot be empty" });
            }
            blog.title = title.trim();
        }
        if (content !== undefined) {
            if (typeof content !== "string" || !content.trim()) {
                return res.status(400).json({ message: "Content cannot be empty" });
            }
            blog.content = content.trim();
        }
        if (category !== undefined) {
            if (!allowedCategories.includes(category)) {
                return res.status(400).json({ message: "Invalid category" });
            }
            blog.category = category;
        }
        if (cover !== undefined) blog.cover = cover;
        if (status !== undefined) {
            if (!["draft", "published"].includes(status)) {
                return res.status(400).json({
                    message: "Status must be draft or published"
                });
            }
            blog.status = status;
        }
        if (tags !== undefined) {
            const normalizedTags = normalizeTags(tags);

            if (normalizedTags === null) {
                return res.status(400).json({
                    message: "Tags must be an array"
                });
            }
            blog.tags = normalizedTags;
        }

        await blog.save();

        res.status(200).json({
            message: "Blog updated successfully!",
            blog
        });

    } catch (error) {
        console.error("Update Blog Error:", error);
        return sendMongooseError(res, error);
    }
});

// DELETE: Delete an existing blog
router.delete("/:id", authMiddleware, async (req, res) => {
    try {
        const blogId = req.params.id;

        if (!mongoose.isValidObjectId(blogId)) {
            return res.status(400).json({
                message: "Invalid blog ID"
            });
        }

        const blog = await Blog.findById(blogId);

        if (!blog) {
            return res.status(404).json({
                message: "Blog not found"
            });
        }

        // Only the author can delete their blog
        if (blog.author.toString() !== req.user.id) {
            return res.status(403).json({
                message: "You are not authorized to delete this blog"
            });
        }

        await blog.deleteOne();

        res.status(200).json({
            message: "Blog deleted successfully!"
        });

    } catch (error) {
        console.error("Delete Blog Error:", error);

        res.status(500).json({
            message: "Server error while deleting blog"
        });
    }
});


// GET: Retrieve blogs created by the logged-in user
router.get("/my", authMiddleware, async (req, res) => {
    try {
        const blogs = await Blog.find({
            author: req.user.id
        })
            .populate("author", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "Your blogs retrieved successfully!",
            count: blogs.length,
            blogs
        });

    } catch (error) {
        console.error("Get My Blogs Error:", error);

        res.status(500).json({
            message: "Server error while retrieving your blogs"
        });
    }
});

// GET: Retrieve one published blog
router.get("/:id", async (req, res) => {
    try {
        const blogId = req.params.id;

        if (!mongoose.isValidObjectId(blogId)) {
            return res.status(400).json({
                message: "Invalid blog ID"
            });
        }

        const blog = await Blog.findOne({
            _id: blogId,
            status: "published"
        }).populate("author", "name email");

        if (!blog) {
            return res.status(404).json({
                message: "Blog not found"
            });
        }

        res.status(200).json({
            message: "Blog retrieved successfully!",
            blog
        });
    } catch (error) {
        console.error("Get Blog Error:", error);

        res.status(500).json({
            message: "Server error while retrieving blog"
        });
    }
});

// GET: Retrieve all blogs
router.get("/", async (req, res) => {
    try {
        const search = typeof req.query.search === "string"
            ? req.query.search.trim()
            : "";
        const category = typeof req.query.category === "string"
            ? req.query.category.trim()
            : "";
        const query = { status: "published" };

        if (category && category !== "all") {
            query.category = category;
        }

        if (search) {
            const safeSearch = escapeRegex(search);
            const matchingUsers = await User.find({
                name: { $regex: safeSearch, $options: "i" }
            }).select("_id").lean();

            query.$or = [
                { title: { $regex: safeSearch, $options: "i" } },
                { content: { $regex: safeSearch, $options: "i" } },
                { tags: { $regex: safeSearch, $options: "i" } },
                { author: { $in: matchingUsers.map(user => user._id) } }
            ];
        }

        const blogs = await Blog.find(query)
            .populate("author", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "Blogs retrieved successfully!",
            count: blogs.length,
            blogs
        });

    } catch (error) {
        console.error("Get Blogs Error:", error);

        res.status(500).json({
            message: "Server error while retrieving blogs"
        });
    }
});

module.exports = router;