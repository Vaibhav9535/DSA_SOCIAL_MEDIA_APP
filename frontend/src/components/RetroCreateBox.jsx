import React, { useState } from 'react';
import { Camera, Send, X } from 'lucide-react';

export function RetroCreateBox({ currentUser, onPostCreated, onRequireAuth }) {
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPicker, setShowPicker] = useState(false);

  if (!currentUser) {
    return (
      <div className="retro-card p-4 mb-6 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-base shrink-0">
            🎓
          </div>
          <div>
            <div className="font-bold text-sm text-neutral-900">Browsing ChanakyaLink as Guest</div>
            <p className="text-xs text-neutral-500">Sign in to share campus updates, post photos, and connect with peers.</p>
          </div>
        </div>
        <button
          onClick={() => onRequireAuth ? onRequireAuth('Sign in or register to publish campus updates and photos.') : null}
          className="retro-button-primary text-xs px-3.5 py-2 font-bold shrink-0 shadow-xs"
        >
          Log In / Sign Up
        </button>
      </div>
    );
  }

  // Available campus images for quick attachment
  const campusImages = [
    { label: 'Campus Main Gate', url: '/campus/campus_main.jpg' },
    { label: 'Sunset Sky', url: '/campus/sunset_campus.jpg' },
    { label: 'Academic Block', url: '/campus/academic_block.jpg' },
    { label: 'Central Library', url: '/campus/library_hall.jpg' },
    { label: 'Amphitheatre', url: '/campus/amphitheatre.jpg' },
    { label: 'Engineering Lab', url: '/campus/engineering_lab.jpg' },
    { label: 'Sports Complex', url: '/campus/sports_complex.jpg' },
    { label: 'Student Lounge', url: '/campus/student_lounge.jpg' },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() && !imageUrl.trim()) return;

    setIsSubmitting(true);
    try {
      await onPostCreated(content.trim(), imageUrl.trim());
      setContent('');
      setImageUrl('');
      setShowPicker(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="retro-card p-4 mb-6 bg-white">
      <div className="flex gap-3 items-start">
        <img 
          src={currentUser.avatar_url} 
          alt={currentUser.full_name} 
          className="w-10 h-10 rounded-full object-cover border border-neutral-300"
        />

        <div className="flex-1">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={`What's on your mind at Chanakya, ${currentUser.full_name.split(' ')[0]}?`}
            rows={2}
            className="w-full text-sm text-neutral-900 placeholder-neutral-400 bg-neutral-50 border border-neutral-200 rounded p-2.5 focus:outline-none focus:border-neutral-400 resize-none"
          />

          {/* Attached Image Preview */}
          {imageUrl && (
            <div className="relative mt-2 border border-neutral-200 rounded overflow-hidden max-h-48 w-full bg-neutral-50 flex items-center justify-center">
              <img src={imageUrl} alt="Selected attachment" className="max-h-48 w-full object-cover" />
              <button
                type="button"
                onClick={() => setImageUrl('')}
                className="absolute top-2 right-2 bg-neutral-900/70 hover:bg-neutral-900 text-white p-1 rounded-full text-xs"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Campus photo picker drawer */}
          {showPicker && (
            <div className="mt-3 p-2 bg-neutral-50 border border-neutral-200 rounded text-xs">
              <div className="font-bold text-neutral-700 mb-2">Select a campus photo or paste link:</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
                {campusImages.map(img => (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => { setImageUrl(img.url); setShowPicker(false); }}
                    className="group border border-neutral-300 rounded overflow-hidden text-left hover:border-[#0095f6]"
                  >
                    <img src={img.url} alt={img.label} className="w-full h-16 object-cover" />
                    <span className="block p-1 text-[10px] text-neutral-700 truncate">{img.label}</span>
                  </button>
                ))}
              </div>
              <input
                type="text"
                placeholder="Or paste any custom image URL..."
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full text-xs p-1.5 border border-neutral-300 rounded bg-white text-neutral-900 focus:outline-none"
              />
            </div>
          )}

          {/* Action Row */}
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-neutral-100">
            <button
              type="button"
              onClick={() => setShowPicker(!showPicker)}
              className="flex items-center gap-1.5 text-xs text-neutral-600 hover:text-neutral-900 retro-button px-3 py-1.5"
            >
              <Camera className="w-4 h-4 text-neutral-700" />
              <span>{imageUrl ? 'Change Photo' : 'Attach Photo'}</span>
            </button>

            <button
              onClick={handleSubmit}
              disabled={isSubmitting || (!content.trim() && !imageUrl.trim())}
              className="retro-button-primary px-4 py-1.5 text-xs font-bold disabled:opacity-40"
            >
              {isSubmitting ? 'Sharing...' : 'Share Post'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
