const foodModel = require('../models/food.model');
const storageService = require('../services/storage.service');
const likeModel = require("../models/likes.model")
const saveModel = require("../models/save.model")
const commentModel = require("../models/comment.model")
const { v4: uuid } = require("uuid")


async function createFood(req, res) {
    const fileUploadResult = await storageService.uploadFile(req.file.buffer, uuid())

    const foodItem = await foodModel.create({
        name: req.body.name,
        description: req.body.description,
        video: fileUploadResult.url,
        foodPartner: req.foodPartner._id
    })

    res.status(201).json({
        message: "food created successfully",
        food: foodItem
    })

}

async function getFoodItems(req, res) {
    const foodItems = await foodModel.find({})
    
    // Fetch comments for each food item
    const foodItemsWithComments = await Promise.all(
        foodItems.map(async (food) => {
            const comments = await commentModel.find({ food: food._id }).select('user userName text createdAt')
            return {
                ...food.toObject(),
                comments: comments
            }
        })
    )
    
    res.status(200).json({
        message: "Food items fetched successfully",
        foodItems: foodItemsWithComments
    })
}


async function likeFood(req, res) {
    const { foodId } = req.body;
    const user = req.user;

    const isAlreadyLiked = await likeModel.findOne({
        user: user._id,
        food: foodId
    })

    if (isAlreadyLiked) {
        await likeModel.deleteOne({
            user: user._id,
            food: foodId
        })

        await foodModel.findByIdAndUpdate(foodId, {
            $inc: { likeCount: -1 }
        })

        return res.status(200).json({
            message: "Food unliked successfully",
            like: false
        })
    }

    const like = await likeModel.create({
        user: user._id,
        food: foodId
    })

    await foodModel.findByIdAndUpdate(foodId, {
        $inc: { likeCount: 1 }
    })

    res.status(201).json({
        message: "Food liked successfully",
        like: true
    })

}

async function saveFood(req, res) {

    const { foodId } = req.body;
    const user = req.user;

    const isAlreadySaved = await saveModel.findOne({
        user: user._id,
        food: foodId
    })

    if (isAlreadySaved) {
        await saveModel.deleteOne({
            user: user._id,
            food: foodId
        })

        await foodModel.findByIdAndUpdate(foodId, {
            $inc: { savesCount: -1 }
        })

        return res.status(200).json({
            message: "Food unsaved successfully",
            save: false
        })
    }

    const save = await saveModel.create({
        user: user._id,
        food: foodId
    })

    await foodModel.findByIdAndUpdate(foodId, {
        $inc: { savesCount: 1 }
    })

    res.status(201).json({
        message: "Food saved successfully",
        save: true
    })

}

async function getSaveFood(req, res) {

    const user = req.user;

    const savedFoods = await saveModel.find({ user: user._id }).populate('food');

    if (!savedFoods || savedFoods.length === 0) {
        return res.status(404).json({ message: "No saved foods found" });
    }

    res.status(200).json({
        message: "Saved foods retrieved successfully",
        savedFoods
    });

}

async function addComment(req, res) {
    const { foodId } = req.params;
    const { text } = req.body;
    const user = req.user;

    if (!text || text.trim() === '') {
        return res.status(400).json({ message: "Comment text cannot be empty" });
    }

    try {
        const comment = await commentModel.create({
            user: user._id,
            food: foodId,
            text: text.trim(),
            userName: user.name || user.email || 'Anonymous'
        });

        // Optionally increment comment count on food item if you have that field
        
        res.status(201).json({
            message: "Comment added successfully",
            comment: {
                _id: comment._id,
                user: comment.user,
                userName: comment.userName,
                text: comment.text,
                createdAt: comment.createdAt
            }
        });
    } catch (error) {
        res.status(500).json({ message: "Error adding comment", error: error.message });
    }
}

async function getComments(req, res) {
    const { foodId } = req.params;

    try {
        const comments = await commentModel.find({ food: foodId })
            .select('user userName text createdAt')
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "Comments retrieved successfully",
            comments
        });
    } catch (error) {
        res.status(500).json({ message: "Error retrieving comments", error: error.message });
    }
}

async function deleteComment(req, res) {
    const { commentId } = req.params;
    const user = req.user;

    try {
        const comment = await commentModel.findById(commentId);

        if (!comment) {
            return res.status(404).json({ message: "Comment not found" });
        }

        // Check if user is the comment owner
        if (comment.user.toString() !== user._id.toString()) {
            return res.status(403).json({ message: "You can only delete your own comments" });
        }

        await commentModel.findByIdAndDelete(commentId);

        res.status(200).json({
            message: "Comment deleted successfully"
        });
    } catch (error) {
        res.status(500).json({ message: "Error deleting comment", error: error.message });
    }
}


module.exports = {
    createFood,
    getFoodItems,
    likeFood,
    saveFood,
    getSaveFood,
    addComment,
    getComments,
    deleteComment
}