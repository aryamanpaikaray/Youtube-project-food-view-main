import React, { useEffect, useState } from 'react'
import '../../styles/reels.css'
import axios from 'axios'
import ReelFeed from '../../components/ReelFeed'

const Saved = () => {
    const [ videos, setVideos ] = useState([])

    useEffect(() => {
        axios.get("http://localhost:3000/api/food/save", { withCredentials: true })
            .then(response => {
                const savedFoods = response.data.savedFoods.map((item) => ({
                    _id: item.food._id,
                    video: item.food.video,
                    description: item.food.description,
                    likeCount: item.food.likeCount,
                    savesCount: item.food.savesCount,
                    comments: item.food.comments || [],
                    foodPartner: item.food.foodPartner,
                }))
                setVideos(savedFoods)
            })
            .catch((error) => console.error('Error fetching saved videos:', error))
    }, [])

    const removeSaved = async (item) => {
        try {
            await axios.post("http://localhost:3000/api/food/save", { foodId: item._id }, { withCredentials: true })
            setVideos((prev) => prev.filter((v) => v._id !== item._id))
        } catch {
            console.error('Error removing saved video')
        }
    }

    const likeVideo = async (item) => {
        try {
            const response = await axios.post("http://localhost:3000/api/food/like", { foodId: item._id }, {withCredentials: true})
            
            if(response.data.like){
                setVideos((prev) => prev.map((v) => v._id === item._id ? { ...v, likeCount: v.likeCount + 1 } : v))
            }else{
                setVideos((prev) => prev.map((v) => v._id === item._id ? { ...v, likeCount: v.likeCount - 1 } : v))
            }
        } catch (error) {
            console.error('Error liking video:', error)
        }
    }

    const commentAdded = (item, newComment) => {
        setVideos((prev) => prev.map((v) => 
            v._id === item._id 
                ? { ...v, comments: [...(v.comments || []), newComment] }
                : v
        ))
    }

    return (
        <ReelFeed
            items={videos}
            onLike={likeVideo}
            onSave={removeSaved}
            onComment={commentAdded}
            emptyMessage="No saved videos yet."
        />
    )
}

export default Saved
