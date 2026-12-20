'use client';

import React, { useState, useEffect, useCallback, memo } from 'react';
import {
  Save,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  GripVertical,
  Image as ImageIcon,
  Play,
  Film,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import { saveHeroSlidesAction } from '@/lib/db/actions';
import { peekAdminBundle, loadAdminBundle, invalidateAdminCache } from '@/lib/admin-client-cache';
import { parseHeroMedia } from '@/lib/hero-media';
import type { HeroSlide } from '@/lib/db/mock-data';

interface SlideEditorCardProps {
  slide: HeroSlide;
  index: number;
  totalSlides: number;
  isDragOver: boolean;
  onFieldChange: (index: number, field: keyof HeroSlide, value: any) => void;
  onMoveSlide: (index: number, direction: 'up' | 'down') => void;
  onDeleteSlide: (index: number) => void;
  onDragStartSlide: (index: number) => void;
  onDragOverSlide: (e: React.DragEvent<HTMLDivElement>, index: number) => void;
  onDropSlide: (index: number) => void;
  onDragEndSlide: () => void;
}

const SlideEditorCard = memo(function SlideEditorCard({
  slide,
  index,
  totalSlides,
  isDragOver,
  onFieldChange,
  onMoveSlide,
  onDeleteSlide,
  onDragStartSlide,
  onDragOverSlide,
  onDropSlide,
  onDragEndSlide,
}: SlideEditorCardProps) {
  const media = parseHeroMedia(slide.image_url);
  const isVideoSlide = media.kind !== 'image';

  return (
    <div
      onDragOver={(e) => onDragOverSlide(e, index)}
      onDrop={() => onDropSlide(index)}
      className={`bg-slate-900 border p-6 rounded-xl grid grid-cols-1 md:grid-cols-12 gap-6 relative shadow-sm transition-all ${
        isDragOver
          ? 'border-accent ring-2 ring-accent/30'
          : 'border-slate-800/60 hover:border-slate-750'
      }`}
    >
      {/* Left Column: Image / Video Preview & Sorting Actions (3 cols) */}
      <div className="md:col-span-3 flex flex-col justify-between items-center gap-4">
        <div
          draggable
          onDragStart={() => onDragStartSlide(index)}
          onDragEnd={onDragEndSlide}
          title="ลากเพื่อสลับลำดับสไลด์ (Drag to reorder)"
          className="relative w-full aspect-[16/10] bg-slate-950 rounded-lg overflow-hidden border border-slate-800 flex items-center justify-center text-slate-600 cursor-grab active:cursor-grabbing"
        >
          {media.kind === 'youtube' ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={media.thumbnailUrl}
                alt="YouTube video preview"
                loading="lazy"
                decoding="async"
                draggable={false}
                className="w-full h-full object-cover pointer-events-none"
              />
              <div className="absolute inset-0 bg-black/25 flex items-center justify-center pointer-events-none">
                <div className="w-10 h-10 rounded-full bg-red-600/95 text-white flex items-center justify-center shadow-lg">
                  <Play className="w-4 h-4 fill-white ml-0.5" />
                </div>
              </div>
              <div className="absolute bottom-2 right-2 bg-red-600 text-white text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider shadow">
                YouTube Video
              </div>
            </>
          ) : media.kind === 'vimeo' ? (
            <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center gap-1.5 text-sky-400 pointer-events-none">
              <Film className="w-7 h-7" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Vimeo Video</span>
            </div>
          ) : media.kind === 'video' ? (
            <>
              <video
                src={media.rawUrl}
                muted
                loop
                autoPlay
                playsInline
                className="w-full h-full object-cover pointer-events-none"
              />
              <div className="absolute bottom-2 right-2 bg-indigo-600 text-white text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider shadow">
                MP4 Video
              </div>
            </>
          ) : slide.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={slide.image_url}
              alt="Thumbnail preview"
              loading="lazy"
              decoding="async"
              draggable={false}
              className="w-full h-full object-cover pointer-events-none"
            />
          ) : (
            <ImageIcon className="w-8 h-8" />
          )}
          <div className="absolute top-2 left-2 bg-black/80 text-white text-[10px] font-bold px-2.5 py-1 rounded border border-white/15 tracking-widest uppercase flex items-center gap-1">
            <GripVertical className="w-3 h-3 text-accent" />
            <span>Slide {index + 1}</span>
          </div>
        </div>

        {/* Prominent Move Up / Move Down & Delete Buttons */}
        <div className="flex items-center justify-between w-full border-t border-slate-850 pt-3 gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onMoveSlide(index, 'up')}
              disabled={index === 0}
              className="px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 rounded-md flex items-center gap-1 text-[11px] font-semibold disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
              title="เลื่อนสไลด์ขึ้น (Move Up)"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span>ขึ้น</span>
            </button>
            <button
              type="button"
              onClick={() => onMoveSlide(index, 'down')}
              disabled={index === totalSlides - 1}
              className="px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 rounded-md flex items-center gap-1 text-[11px] font-semibold disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
              title="เลื่อนสไลด์ลง (Move Down)"
            >
              <ArrowDown className="w-3.5 h-3.5" />
              <span>ลง</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => onDeleteSlide(index)}
            className="p-2 bg-red-550/5 hover:bg-red-500/10 text-red-400 hover:text-red-300 border border-red-500/20 rounded-md cursor-pointer transition-colors"
            title="ลบสไลด์ (Delete Slide)"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Right Column: Slide Text Inputs (9 cols) */}
      <div className="md:col-span-9 grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
        {/* Image or Video URL */}
        <div className="md:col-span-2 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <label className="text-[9px] text-slate-450 uppercase font-bold tracking-wider">
              Slide Image or Video URL (Image / YouTube / Vimeo / MP4)
            </label>
            {isVideoSlide && (
              <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                ✓ ตรวจพบวิดีโอ ({media.kind.toUpperCase()}) • เล่นอัตโนมัติเต็มจอ
              </span>
            )}
          </div>
          <input
            type="text"
            value={slide.image_url}
            onChange={(e) => onFieldChange(index, 'image_url', e.target.value)}
            placeholder="วางลิงก์รูปภาพ, YouTube (youtube.com/watch?v=... หรือ youtu.be/...), Vimeo หรือ .mp4"
            className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-slate-200 outline-none focus:border-accent"
            required
          />
        </div>

        {/* Headline */}
        <div className="space-y-1">
          <label className="text-[9px] text-slate-450 uppercase font-bold tracking-wider">Headline Title</label>
          <input
            type="text"
            value={slide.headline || ''}
            onChange={(e) => onFieldChange(index, 'headline', e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-slate-200 outline-none focus:border-accent"
          />
        </div>

        {/* Subheadline */}
        <div className="space-y-1">
          <label className="text-[9px] text-slate-450 uppercase font-bold tracking-wider">Subheading (Top badge)</label>
          <input
            type="text"
            value={slide.subheadline || ''}
            onChange={(e) => onFieldChange(index, 'subheadline', e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-slate-200 outline-none focus:border-accent"
          />
        </div>

        {/* Button Text */}
        <div className="space-y-1">
          <label className="text-[9px] text-slate-450 uppercase font-bold tracking-wider">Button Text</label>
          <input
            type="text"
            value={slide.button_text || ''}
            onChange={(e) => onFieldChange(index, 'button_text', e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-slate-200 outline-none focus:border-accent"
          />
        </div>

        {/* Button Link */}
        <div className="space-y-1">
          <label className="text-[9px] text-slate-450 uppercase font-bold tracking-wider">Button Redirect Link</label>
          <input
            type="text"
            value={slide.button_link || ''}
            onChange={(e) => onFieldChange(index, 'button_link', e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-slate-200 outline-none focus:border-accent"
          />
        </div>

        {/* Overlay Color */}
        <div className="space-y-1">
          <label className="text-[9px] text-slate-450 uppercase font-bold tracking-wider">Overlay Tint Color</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={slide.overlay_color || '#000000'}
              onChange={(e) => onFieldChange(index, 'overlay_color', e.target.value)}
              className="w-8 h-8 rounded border-0 bg-transparent cursor-pointer"
            />
            <code className="text-[10px] text-slate-400 font-mono uppercase">{slide.overlay_color}</code>
          </div>
        </div>

        {/* Overlay Opacity */}
        <div className="space-y-1">
          <div className="flex justify-between items-baseline">
            <label className="text-[9px] text-slate-450 uppercase font-bold tracking-wider">Overlay Opacity</label>
            <span className="text-[9px] text-accent font-bold font-mono">{((slide.overlay_opacity ?? 0.4) * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={slide.overlay_opacity ?? 0.4}
            onChange={(e) => onFieldChange(index, 'overlay_opacity', parseFloat(e.target.value))}
            className="w-full accent-accent bg-slate-950 cursor-pointer h-1 rounded"
          />
        </div>
      </div>
    </div>
  );
});

export default function HeroPage() {
  const initialCached = peekAdminBundle();
  const [hotelId, setHotelId] = useState(initialCached?.hotel?.id || '');
  const [slides, setSlides] = useState<HeroSlide[]>(initialCached?.slides || []);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(!initialCached?.complete);
  const [isSaving, setIsSaving] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const getActiveSlides = useCallback(async (force = false) => {
    try {
      const cached = !force ? peekAdminBundle() : null;
      if (cached?.complete) {
        setHotelId(cached.hotel.id);
        setSlides(cached.slides || []);
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      const data = await loadAdminBundle({ force });
      if (data?.hotel) {
        setHotelId(data.hotel.id);
        setSlides(data.slides || []);
      }
    } catch (err) {
      console.error('Failed to load slides via API:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void getActiveSlides(false);
    const onHotelChanged = () => {
      void getActiveSlides(true);
    };
    window.addEventListener('active-hotel-changed', onHotelChanged);
    return () => window.removeEventListener('active-hotel-changed', onHotelChanged);
  }, [getActiveSlides]);

  const handleFieldChange = useCallback((index: number, field: keyof HeroSlide, value: any) => {
    setSlides((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [field]: value,
      };
      return updated;
    });
  }, []);

  const addSlide = useCallback(() => {
    setSlides((prev) => [
      ...prev,
      {
        id: `slide-${Date.now()}`,
        hotel_id: hotelId,
        image_url: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1600&q=80',
        headline: 'Brand New Experience',
        subheadline: 'Luxury Redefined',
        button_text: 'Book Now',
        button_link: '#booking',
        overlay_color: '#000000',
        overlay_opacity: 0.4,
        sort_order: prev.length,
      },
    ]);
  }, [hotelId]);

  const deleteSlide = useCallback((index: number) => {
    setSlides((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((slide, idx) => ({
          ...slide,
          sort_order: idx,
        }))
    );
  }, []);

  const moveSlide = useCallback((index: number, direction: 'up' | 'down') => {
    setSlides((prev) => {
      if (direction === 'up' && index === 0) return prev;
      if (direction === 'down' && index === prev.length - 1) return prev;

      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[targetIndex];
      updated[targetIndex] = temp;

      return updated.map((slide, idx) => ({
        ...slide,
        sort_order: idx,
      }));
    });
  }, []);

  const handleDragStartSlide = useCallback((index: number) => {
    setDragIndex(index);
  }, []);

  const handleDragOverSlide = useCallback((e: React.DragEvent<HTMLDivElement>, index: number) => {
    e.preventDefault();
    setDragOverIndex(index);
  }, []);

  const handleDropSlide = useCallback(
    (targetIndex: number) => {
      if (dragIndex === null || dragIndex === targetIndex) {
        setDragIndex(null);
        setDragOverIndex(null);
        return;
      }
      setSlides((prev) => {
        const updated = [...prev];
        const [moved] = updated.splice(dragIndex, 1);
        updated.splice(targetIndex, 0, moved);
        return updated.map((slide, idx) => ({
          ...slide,
          sort_order: idx,
        }));
      });
      setDragIndex(null);
      setDragOverIndex(null);
    },
    [dragIndex]
  );

  const handleDragEndSlide = useCallback(() => {
    setDragIndex(null);
    setDragOverIndex(null);
  }, []);

  const handleSaveSlides = async () => {
    setIsSaving(true);
    setNotification(null);

    const invalidSlide = slides.find((s) => !s.image_url?.trim());
    if (invalidSlide) {
      setNotification({
        type: 'error',
        message: 'All hero slides must have a valid Image URL.',
      });
      setIsSaving(false);
      return;
    }

    const orderedSlides = slides.map((s, idx) => ({
      ...s,
      sort_order: idx,
    }));

    const result = await saveHeroSlidesAction(hotelId || 'theparphuket', orderedSlides);

    if (result.success) {
      invalidateAdminCache(hotelId);
      const fresh = await loadAdminBundle({ force: true });
      if (fresh?.slides) {
        setSlides(fresh.slides);
      }
      setNotification({
        type: 'success',
        message: 'Hero slider configuration saved successfully. Slider updates are now live.',
      });
      setTimeout(() => setNotification(null), 4000);
    } else {
      setNotification({
        type: 'error',
        message: result.error || 'Failed to save slides.',
      });
    }
    setIsSaving(false);
  };

  if (isLoading) {
    return (
      <div className="py-24 text-center text-slate-400 font-medium">
        Loading hero slides...
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-8 text-left">
      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800/40 pb-5">
        <div className="space-y-1">
          <h1 className="text-xl md:text-2xl font-bold text-white tracking-wide uppercase">
            Hero Slider Editor
          </h1>
          <p className="text-xs text-slate-400 font-medium">
            Add, delete, or reorder the prominent background slides shown on your homepage hero carousel.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-center">
          <button
            onClick={addSlide}
            className="bg-slate-800 hover:bg-slate-750 border border-slate-700/60 text-white font-bold text-xs tracking-wider uppercase py-3.5 px-6 rounded-lg flex items-center gap-2 transition-all active:scale-[0.98]"
          >
            <Plus className="w-4 h-4 text-accent" />
            Add Slide
          </button>

          <button
            onClick={handleSaveSlides}
            disabled={isSaving}
            className="bg-accent hover:opacity-90 text-primary font-bold text-xs tracking-wider uppercase py-3.5 px-6 rounded-lg shadow-md flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
          >
            {isSaving ? 'Publishing...' : 'Publish Slides'}
            <Save className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* NOTIFICATION TOAST */}
      {notification && (
        <div
          className={`p-4 rounded-lg flex items-start gap-3 border ${
            notification.type === 'success'
              ? 'bg-green-500/10 border-green-500/20 text-green-400'
              : 'bg-red-500/10 border-red-500/20 text-red-400'
          } animate-fade-in`}
        >
          {notification.type === 'success' ? (
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
          )}
          <div className="space-y-0.5">
            <h5 className="text-xs font-bold uppercase tracking-wider">Hero Configuration</h5>
            <p className="text-[11px] leading-relaxed opacity-90">{notification.message}</p>
          </div>
        </div>
      )}

      {/* SLIDES LIST */}
      {slides.length > 0 ? (
        <div className="space-y-6">
          {slides.map((slide, index) => (
            <SlideEditorCard
              key={slide.id}
              slide={slide}
              index={index}
              totalSlides={slides.length}
              isDragOver={dragOverIndex === index && dragIndex !== index}
              onFieldChange={handleFieldChange}
              onMoveSlide={moveSlide}
              onDeleteSlide={deleteSlide}
              onDragStartSlide={handleDragStartSlide}
              onDragOverSlide={handleDragOverSlide}
              onDropSlide={handleDropSlide}
              onDragEndSlide={handleDragEndSlide}
            />
          ))}
        </div>
      ) : (
        <div className="py-20 bg-slate-900 border border-slate-800/60 rounded-xl text-center text-slate-450">
          <ImageIcon className="w-12 h-12 text-slate-700 mx-auto mb-3" />
          <p className="text-sm font-bold uppercase tracking-wider">No Hero Slides Configured</p>
          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
            Click &ldquo;Add Slide&rdquo; above to create your first visual homepage background slides.
          </p>
        </div>
      )}

      <div className="p-4 bg-slate-900/50 border border-slate-850 rounded-lg flex items-start gap-2.5 text-[10px] text-slate-500 leading-relaxed">
        <AlertCircle className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
        <span>
          รองรับทั้งรูปภาพ (แนะนำ WebP ขนาด 1920px อัตราส่วน 16:9) และวิดีโอแบนเนอร์จาก YouTube (youtube.com / youtu.be / Shorts), Vimeo หรือลิงก์ไฟล์วิดีโอตรง (.mp4 / .webm) โดยวิดีโอจะเล่นอัตโนมัติแบบปิดเสียงและวนลูปเต็มจอ
        </span>
      </div>
    </div>
  );
}
