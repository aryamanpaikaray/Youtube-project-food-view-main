import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'

// Reusable feed for vertical reels
// Props:
// - items: Array of video items { _id, video, description, likeCount, savesCount, comments, foodPartner }
// - onLike: (item) => void | Promise<void>
// - onSave: (item) => void | Promise<void>
// - onComment: (item, comment) => void | Promise<void>
// - emptyMessage: string
const ReelFeed = ({ items = [{
  _id: "v1",
  video: "https://ik.imagekit.io/jeqpbw2myk/food-video-1.mp4",
  description: "Delicious pasta recipe!",
  likeCount: 120,
  savesCount: 30,
  comments: [
    { user: "Alice", text: "Looks tasty!" },
    { user: "Bob", text: "Can't wait to try this." }
  ],
  foodPartner: '/create-food'
}
], onLike, onSave, onComment, emptyMessage = 'No videos yet.' }) => {
  const videoRefs = useRef(new Map())
  const [selectedItem, setSelectedItem] = useState(null)
  const [commentText, setCommentText] = useState('')
  const [isLoadingComment, setIsLoadingComment] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target
          if (!(video instanceof HTMLVideoElement)) return
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            video.play().catch(() => { /* ignore autoplay errors */ })
          } else {
            video.pause()
          }
        })
      },
      { threshold: [0, 0.25, 0.6, 0.9, 1] }
    )

    videoRefs.current.forEach((vid) => observer.observe(vid))
    return () => observer.disconnect()
  }, [items])

  const setVideoRef = (id) => (el) => {
    if (!el) { videoRefs.current.delete(id); return }
    videoRefs.current.set(id, el)
  }

  const handleOpenComments = (item) => {
    setSelectedItem(item)
    setCommentText('')
  }

  const handleCloseComments = () => {
    setSelectedItem(null)
    setCommentText('')
  }

  const handleAddComment = async (e) => {
    e.preventDefault()
    
    if (!commentText.trim()) return
    if (!selectedItem) return

    setIsLoadingComment(true)
    try {
      const response = await axios.post(
        `http://localhost:3000/api/food/comment/${selectedItem._id}`,
        { text: commentText },
        { withCredentials: true }
      )

      const newComment = response.data.comment
      
      // Update the selected item with new comment
      setSelectedItem(prev => ({
        ...prev,
        comments: [...(prev.comments || []), newComment]
      }))

      // Also update in items
      onComment?.(selectedItem, newComment)
      
      setCommentText('')
    } catch (error) {
      console.error('Error adding comment:', error)
      alert('Failed to add comment')
    } finally {
      setIsLoadingComment(false)
    }
  }

  return (
    <>
      <div className="reels-page">
        <div className="reels-feed" role="list">
          {items.length === 0 && (
            <div className="empty-state">
              <p>{emptyMessage}</p>
            </div>
          )}

          {items.map((item) => (
            <section key={item._id} className="reel" role="listitem">
              <video
                ref={setVideoRef(item._id)}
                className="reel-video"
                src={item.video}
                muted
                playsInline
                loop
                preload="metadata"
              />

              <div className="reel-overlay">
                <div className="reel-overlay-gradient" aria-hidden="true" />
                <div className="reel-actions">
                  <div className="reel-action-group">
                    <button
                      onClick={onLike ? () => onLike(item) : undefined}
                      className="reel-action"
                      aria-label="Like"
                    >
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 22l7.8-8.6 1-1a5.5 5.5 0 0 0 0-7.8z" />
                      </svg>
                    </button>
                    <div className="reel-action__count">{item.likeCount ?? item.likesCount ?? item.likes ?? 0}</div>
                  </div>

                  <div className="reel-action-group">
                    <button
                      className="reel-action"
                      onClick={onSave ? () => onSave(item) : undefined}
                      aria-label="Bookmark"
                    >
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" />
                      </svg>
                    </button>
                    <div className="reel-action__count">{item.savesCount ?? item.bookmarks ?? item.saves ?? 0}</div>
                  </div>

                  <div className="reel-action-group">
                    <button 
                      className="reel-action" 
                      aria-label="Comments"
                      onClick={() => handleOpenComments(item)}
                    >
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z" />
                      </svg>
                    </button>
                    <div className="reel-action__count">{item.comments?.length ?? 0}</div>
                  </div>
                </div>

                <div className="reel-content">
                  <p className="reel-description" title={item.description}>{item.description}</p>
                  {item.foodPartner && (
                    <Link className="reel-btn" to={"/food-partner/" + item.foodPartner} aria-label="Visit store">Visit store</Link>
                  )}
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>

      {/* Comments Modal */}
      {selectedItem && (
        <div className="comments-modal-overlay" onClick={handleCloseComments}>
          <div className="comments-modal" onClick={e => e.stopPropagation()}>
            <div className="comments-modal-header">
              <h3>Comments ({selectedItem.comments?.length ?? 0})</h3>
              <button className="comments-close-btn" onClick={handleCloseComments}>✕</button>
            </div>

            <div className="comments-list">
              {selectedItem.comments && selectedItem.comments.length > 0 ? (
                selectedItem.comments.map((comment, idx) => (
                  <div key={comment._id || idx} className="comment-item">
                    <div className="comment-author">{comment.userName}</div>
                    <div className="comment-text">{comment.text}</div>
                    {comment.createdAt && (
                      <div className="comment-time">
                        {new Date(comment.createdAt).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="comments-empty">No comments yet</div>
              )}
            </div>

            <form className="comments-form" onSubmit={handleAddComment}>
              <input
                type="text"
                placeholder="Add a comment..."
                value={commentText}
                onChange={e => setCommentText(e.target.value)}
                disabled={isLoadingComment}
                className="comments-input"
              />
              <button 
                type="submit" 
                disabled={isLoadingComment || !commentText.trim()}
                className="comments-submit-btn"
              >
                {isLoadingComment ? '...' : 'Post'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

export default ReelFeed
