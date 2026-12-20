'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { HeroSlideEffectId } from '@/lib/hero-animations';
import { parseHeroMedia } from '@/lib/hero-media';

function SlideMediaContent({
  src,
  alt,
  imgClassName,
  isActive,
  loading = 'eager',
}: {
  src: string;
  alt: string;
  imgClassName: string;
  isActive: boolean;
  loading?: 'eager' | 'lazy';
}) {
  const media = parseHeroMedia(src);

  if (media.kind === 'youtube') {
    return (
      <div
        className="relative w-full h-full overflow-hidden bg-slate-950"
        style={{ containerType: 'size' }}
      >
        {/* Instant poster thumbnail underneath so there is zero black flash */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={media.thumbnailUrl}
          alt={alt}
          loading={loading}
          draggable={false}
          className={`${imgClassName} pointer-events-none select-none`}
        />
        {isActive && (
          <iframe
            src={media.embedUrl}
            title={alt || 'Hotel Hero Video'}
            allow="autoplay; encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            tabIndex={-1}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none border-0 scale-[1.06]"
            style={{
              width: 'max(100cqw, 177.78cqh)',
              height: 'max(100cqh, 56.25cqw)',
            }}
          />
        )}
      </div>
    );
  }

  if (media.kind === 'vimeo') {
    return (
      <div
        className="relative w-full h-full overflow-hidden bg-slate-950"
        style={{ containerType: 'size' }}
      >
        {isActive && (
          <iframe
            src={media.embedUrl}
            title={alt || 'Hotel Hero Video'}
            allow="autoplay; fullscreen; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            tabIndex={-1}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none border-0 scale-[1.06]"
            style={{
              width: 'max(100cqw, 177.78cqh)',
              height: 'max(100cqh, 56.25cqw)',
            }}
          />
        )}
      </div>
    );
  }

  if (media.kind === 'video') {
    return (
      <video
        src={media.rawUrl}
        autoPlay={isActive}
        muted
        loop
        playsInline
        preload={isActive ? 'auto' : 'metadata'}
        className={`${imgClassName} pointer-events-none select-none`}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={media.rawUrl}
      alt={alt}
      loading={loading}
      draggable={false}
      className={`${imgClassName} pointer-events-none select-none`}
    />
  );
}

export interface SwipeablePhotoSliderProps {
  photos: string[];
  alt: string;
  className?: string;
  imgClassName?: string;
  style?: React.CSSProperties;
  controlledIndex?: number;
  onIndexChange?: (index: number) => void;
  onTapPhoto?: (index: number) => void;
  arrowsMode?: 'always' | 'desktop-hover' | 'bottom-right' | 'none';
  showDots?: boolean;
  dotsBottomClass?: string;
  showCounter?: boolean;
  counterPositionClass?: string;
  transitionEffect?: HeroSlideEffectId;
  autoPlayMs?: number;
  children?: React.ReactNode;
}

/**
 * Smooth 60fps Touch + Pointer Drag Photo Slider.
 * - Native finger swipe on mobile (`touch-action: pan-y` preserves smooth vertical page scroll)
 * - Mouse drag support so Dashboard Mobile Preview can also be dragged on desktop
 * - Safe inline styles so `.dashboard-light-override` never hides white controls/dots
 */
export function SwipeablePhotoSlider({
  photos,
  alt,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  style,
  controlledIndex,
  onIndexChange,
  onTapPhoto,
  arrowsMode = 'desktop-hover',
  showDots = true,
  dotsBottomClass = 'bottom-3',
  showCounter = false,
  counterPositionClass = 'bottom-3 right-3',
  transitionEffect = 'slide',
  autoPlayMs = 0,
  children,
}: SwipeablePhotoSliderProps) {
  const validPhotos = photos.filter(Boolean);
  const count = validPhotos.length;

  const [internalIdx, setInternalIdx] = useState(0);
  const activeIdx =
    count > 0
      ? ((controlledIndex !== undefined ? controlledIndex : internalIdx) % count + count) % count
      : 0;

  const [prevIdx, setPrevIdx] = useState<number | null>(null);
  const [navDir, setNavDir] = useState<1 | -1>(1);
  const [animSeq, setAnimSeq] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const lastIdxRef = useRef(activeIdx);

  useEffect(() => {
    if (activeIdx !== lastIdxRef.current && count > 1) {
      const oldIdx = lastIdxRef.current;
      const forwardDist = (activeIdx - oldIdx + count) % count;
      const backwardDist = (oldIdx - activeIdx + count) % count;
      setNavDir(forwardDist <= backwardDist ? 1 : -1);
      setPrevIdx(oldIdx);
      setAnimSeq((s) => s + 1);
      lastIdxRef.current = activeIdx;
    }
  }, [activeIdx, count]);

  const setIndex = useCallback(
    (next: number) => {
      if (count <= 0) return;
      const wrapped = ((next % count) + count) % count;
      if (controlledIndex === undefined) {
        setInternalIdx(wrapped);
      }
      onIndexChange?.(wrapped);
    },
    [count, controlledIndex, onIndexChange]
  );

  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const activeSlideMedia = validPhotos[activeIdx] ? parseHeroMedia(validPhotos[activeIdx]) : null;
  const activeIsVideo = Boolean(activeSlideMedia && activeSlideMedia.kind !== 'image');
  const effectiveAutoPlayMs =
    autoPlayMs >= 1500 ? (activeIsVideo ? Math.max(autoPlayMs, 15000) : autoPlayMs) : 0;

  // Smooth auto-play timer (pauses automatically on hover or active drag)
  useEffect(() => {
    if (!effectiveAutoPlayMs || count <= 1 || isHovered || isDragging) {
      return;
    }
    const timer = setInterval(() => {
      setIndex(activeIdx + 1);
    }, effectiveAutoPlayMs);
    return () => clearInterval(timer);
  }, [effectiveAutoPlayMs, count, isHovered, isDragging, activeIdx, setIndex]);

  const gestureRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startTime: number;
    axis: 'x' | 'y' | null;
    lastDx: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    startTime: 0,
    axis: null,
    lastDx: 0,
  });

  const didSwipeRef = useRef(false);

  const finishGesture = useCallback(() => {
    const g = gestureRef.current;
    if (!g.active) return;
    g.active = false;
    setIsDragging(false);

    if (g.axis === 'x' && count > 1) {
      const elapsed = Math.max(1, Date.now() - g.startTime);
      const velocity = Math.abs(g.lastDx) / elapsed; // px/ms
      if (Math.abs(g.lastDx) > 36 || (Math.abs(g.lastDx) > 16 && velocity > 0.28)) {
        if (g.lastDx < 0) {
          setIndex(activeIdx + 1);
        } else {
          setIndex(activeIdx - 1);
        }
      }
    }

    setDragOffset(0);
  }, [activeIdx, count, setIndex]);

  // Touch handlers (Mobile phones & tablets)
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    didSwipeRef.current = false;
    gestureRef.current = {
      active: true,
      startX: t.clientX,
      startY: t.clientY,
      startTime: Date.now(),
      axis: null,
      lastDx: 0,
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g.active || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - g.startX;
    const dy = t.clientY - g.startY;

    if (g.axis === null) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      g.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      if (g.axis === 'x' && count > 1) {
        setIsDragging(true);
      }
    }

    if (g.axis === 'x') {
      didSwipeRef.current = true;
      g.lastDx = dx;
      if (count > 1) {
        setDragOffset(dx);
      }
    }
  };

  const handleTouchEnd = () => {
    finishGesture();
  };

  // Mouse drag handlers (Desktop & Dashboard Mobile Preview testing)
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 || count <= 1) return;
    didSwipeRef.current = false;
    gestureRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      axis: null,
      lastDx: 0,
    };

    const onWindowMouseMove = (ev: MouseEvent) => {
      const g = gestureRef.current;
      if (!g.active) return;
      const dx = ev.clientX - g.startX;
      const dy = ev.clientY - g.startY;

      if (g.axis === null) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        g.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
        if (g.axis === 'x') setIsDragging(true);
      }

      if (g.axis === 'x') {
        didSwipeRef.current = true;
        g.lastDx = dx;
        setDragOffset(dx);
      }
    };

    const onWindowMouseUp = () => {
      window.removeEventListener('mousemove', onWindowMouseMove);
      window.removeEventListener('mouseup', onWindowMouseUp);
      finishGesture();
    };

    window.addEventListener('mousemove', onWindowMouseMove);
    window.addEventListener('mouseup', onWindowMouseUp);
  };

  const handleContainerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (didSwipeRef.current) {
      e.preventDefault();
      e.stopPropagation();
      didSwipeRef.current = false;
      return;
    }
    if (onTapPhoto) {
      onTapPhoto(activeIdx);
    }
  };

  const stopControlBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  if (count === 0) return null;

  // Compute compact window of up to 7 pagination dots
  const maxDots = 7;
  let dotStart = 0;
  let dotEnd = count;
  if (count > maxDots) {
    dotStart = Math.max(0, Math.min(activeIdx - 3, count - maxDots));
    dotEnd = dotStart + maxDots;
  }

  const useStackedEffect = transitionEffect !== 'slide' && count > 1;

  const getIncomingAnimClass = (): string => {
    switch (transitionEffect) {
      case 'ken-burns':
        return 'hero-fx-ken-burns-in';
      case 'crossfade':
        return 'hero-fx-crossfade-in';
      case 'parallax-curtain':
        return navDir >= 0 ? 'hero-fx-parallax-curtain-next' : 'hero-fx-parallax-curtain-prev';
      case 'zoom-out-fade':
        return 'hero-fx-zoom-out-fade-in';
      case 'blur-dissolve':
        return 'hero-fx-blur-dissolve-in';
      case 'split-curtain':
        return 'hero-fx-split-curtain-in';
      case 'iris-reveal':
        return 'hero-fx-iris-reveal-in';
      case 'cube-3d':
        return navDir >= 0 ? 'hero-fx-cube-3d-next' : 'hero-fx-cube-3d-prev';
      case 'vertical-glide':
        return navDir >= 0 ? 'hero-fx-vertical-glide-next' : 'hero-fx-vertical-glide-prev';
      case 'diagonal-wipe':
        return 'hero-fx-diagonal-wipe-in';
      case 'diamond-bloom':
        return 'hero-fx-diamond-bloom-in';
      case 'cinema-bars':
        return 'hero-fx-cinema-bars-in';
      case 'zoom-in-punch':
        return 'hero-fx-zoom-in-punch';
      case 'flip-x-3d':
        return 'hero-fx-flip-x-3d-in';
      case 'card-stack':
        return 'hero-fx-card-stack-in';
      case 'pan-left-zoom':
        return 'hero-fx-pan-left-zoom';
      case 'pan-right-zoom':
        return 'hero-fx-pan-right-zoom';
      case 'skew-glide':
        return navDir >= 0 ? 'hero-fx-skew-glide-next' : 'hero-fx-skew-glide-prev';
      case 'rotate-zoom':
        return 'hero-fx-rotate-zoom-in';
      case 'flash-exposure':
        return 'hero-fx-flash-exposure-in';
      case 'vintage-warm':
        return 'hero-fx-vintage-warm-in';
      case 'noir-to-color':
        return 'hero-fx-noir-to-color-in';
      case 'spotlight-corner':
        return 'hero-fx-spotlight-corner-in';
      case 'bottom-rise-fade':
        return 'hero-fx-bottom-rise-fade-in';
      case 'top-drop-curtain':
        return 'hero-fx-top-drop-curtain-in';
      case 'bottom-wipe-up':
        return 'hero-fx-bottom-wipe-up-in';
      case 'bounce-settle':
        return navDir >= 0 ? 'hero-fx-bounce-settle-next' : 'hero-fx-bounce-settle-prev';
      case 'prism-shift':
        return 'hero-fx-prism-shift-in';
      case 'breathing-pulse':
        return 'hero-fx-breathing-pulse';
      default:
        return '';
    }
  };

  const getOutgoingAnimClass = (): string => {
    if (transitionEffect === 'parallax-curtain') return 'hero-fx-parallax-underlay';
    if (transitionEffect === 'blur-dissolve') return 'hero-fx-blur-dissolve-out';
    if (transitionEffect === 'card-stack') return 'hero-fx-card-stack-out';
    return '';
  };

  const isContinuousMotionEffect =
    transitionEffect === 'ken-burns' ||
    transitionEffect === 'pan-left-zoom' ||
    transitionEffect === 'pan-right-zoom' ||
    transitionEffect === 'breathing-pulse';

  return (
    <div
      className={`relative overflow-hidden select-none group/slider ${
        onTapPhoto ? 'cursor-pointer' : count > 1 ? 'cursor-grab active:cursor-grabbing' : ''
      } ${className}`}
      style={{
        touchAction: 'pan-y',
        ...style,
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onClick={handleContainerClick}
    >
      {useStackedEffect ? (
        /* Stacked GPU-Accelerated Effect Stage (9 Cinematic Transition Effects) */
        <div
          className="relative w-full h-full overflow-hidden bg-slate-950"
          style={
            isDragging && dragOffset !== 0
              ? { transform: `translate3d(${dragOffset * 0.25}px, 0, 0)` }
              : undefined
          }
        >
          {prevIdx !== null && prevIdx !== activeIdx && validPhotos[prevIdx] && (
            <div
              key={`prev-${prevIdx}-${animSeq}`}
              className={`absolute inset-0 z-0 overflow-hidden ${getOutgoingAnimClass()}`}
            >
              <SlideMediaContent
                src={validPhotos[prevIdx]}
                alt={`${alt} ${prevIdx + 1}`}
                imgClassName={imgClassName}
                isActive={false}
              />
            </div>
          )}

          <div
            key={`active-${activeIdx}-${transitionEffect}-${animSeq}`}
            className={`absolute inset-0 z-[1] overflow-hidden will-change-transform ${
              !activeIsVideo && (animSeq > 0 || isContinuousMotionEffect) ? getIncomingAnimClass() : ''
            }`}
          >
            <SlideMediaContent
              src={validPhotos[activeIdx]}
              alt={activeIdx === 0 ? alt : `${alt} ${activeIdx + 1}`}
              imgClassName={imgClassName}
              isActive={true}
              loading="eager"
            />
          </div>

          {/* Preload next slide seamlessly in background */}
          {count > 1 && (() => {
            const nextMedia = parseHeroMedia(validPhotos[(activeIdx + 1) % count]);
            const preloadSrc =
              nextMedia.kind === 'image'
                ? nextMedia.rawUrl
                : nextMedia.kind === 'youtube'
                  ? nextMedia.thumbnailUrl
                  : '';
            return preloadSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preloadSrc} alt="" aria-hidden="true" className="hidden" />
            ) : null;
          })()}
        </div>
      ) : (
        /* Horizontal Sliding Track */
        <div
          className="flex w-full h-full will-change-transform"
          style={{
            transform: `translate3d(calc(-${activeIdx * 100}% + ${dragOffset}px), 0, 0)`,
            transition: isDragging ? 'none' : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {validPhotos.map((src, idx) => {
            const isNear =
              Math.abs(idx - activeIdx) <= 1 ||
              (activeIdx === 0 && idx === count - 1) ||
              (activeIdx === count - 1 && idx === 0);

            return (
              <div key={`${src}-${idx}`} className="w-full h-full shrink-0 relative overflow-hidden">
                <SlideMediaContent
                  src={src}
                  alt={idx === 0 ? alt : `${alt} ${idx + 1}`}
                  imgClassName={imgClassName}
                  isActive={idx === activeIdx}
                  loading={isNear ? 'eager' : 'lazy'}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Subtle Bottom Auto-Play Progress Bar */}
      {effectiveAutoPlayMs >= 1500 && count > 1 && !isHovered && !isDragging && (
        <div className="absolute bottom-0 left-0 right-0 h-[3px] z-20 bg-white/15 pointer-events-none overflow-hidden">
          <div
            key={`bar-${activeIdx}-${transitionEffect}-${animSeq}`}
            className="h-full w-full origin-left bg-white/80"
            style={{
              animation: `heroAutoPlayBar ${effectiveAutoPlayMs}ms linear forwards`,
            }}
          />
        </div>
      )}

      {/* Custom Badge / Overlay Slot */}
      {children}

      {/* Optional Photo Counter Pill (e.g. "1 / 6") */}
      {showCounter && count > 1 && (
        <span
          className={`absolute ${counterPositionClass} z-10 px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wide pointer-events-none backdrop-blur-xs`}
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.58)',
            color: '#ffffff',
          }}
        >
          {activeIdx + 1} / {count}
        </span>
      )}

      {/* Optional Arrow Controls */}
      {count > 1 && arrowsMode === 'bottom-right' && (
        <div
          className="absolute bottom-3.5 right-3.5 z-10 flex items-center gap-1.5"
          onTouchStart={stopControlBubble}
          onMouseDown={stopControlBubble}
          onClick={stopControlBubble}
        >
          <button
            type="button"
            onClick={() => setIndex(activeIdx - 1)}
            className="p-2 rounded-lg shadow-md cursor-pointer transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'rgba(255,255,255,0.92)', color: '#0f172a' }}
            aria-label="Previous photo"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIndex(activeIdx + 1)}
            className="p-2 rounded-lg shadow-md cursor-pointer transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'rgba(255,255,255,0.92)', color: '#0f172a' }}
            aria-label="Next photo"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {count > 1 && (arrowsMode === 'always' || arrowsMode === 'desktop-hover') && (
        <>
          <button
            type="button"
            onTouchStart={stopControlBubble}
            onMouseDown={stopControlBubble}
            onClick={(e) => {
              e.stopPropagation();
              setIndex(activeIdx - 1);
            }}
            className={`absolute left-2.5 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full cursor-pointer transition-opacity ${
              arrowsMode === 'desktop-hover'
                ? 'opacity-0 group-hover/slider:opacity-100 hidden sm:flex'
                : 'flex'
            } items-center justify-center`}
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.42)',
              color: '#ffffff',
            }}
            aria-label="Previous photo"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onTouchStart={stopControlBubble}
            onMouseDown={stopControlBubble}
            onClick={(e) => {
              e.stopPropagation();
              setIndex(activeIdx + 1);
            }}
            className={`absolute right-2.5 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full cursor-pointer transition-opacity ${
              arrowsMode === 'desktop-hover'
                ? 'opacity-0 group-hover/slider:opacity-100 hidden sm:flex'
                : 'flex'
            } items-center justify-center`}
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.42)',
              color: '#ffffff',
            }}
            aria-label="Next photo"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </>
      )}

      {/* Interactive Pagination Dots */}
      {showDots && count > 1 && (
        <div
          className={`absolute ${dotsBottomClass} left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full`}
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.34)' }}
          onTouchStart={stopControlBubble}
          onMouseDown={stopControlBubble}
          onClick={stopControlBubble}
        >
          {validPhotos.slice(dotStart, dotEnd).map((_, offset) => {
            const realIdx = dotStart + offset;
            const isActive = realIdx === activeIdx;
            return (
              <button
                key={realIdx}
                type="button"
                onClick={() => setIndex(realIdx)}
                className="rounded-full transition-all duration-200 cursor-pointer"
                style={{
                  width: isActive ? '16px' : '6px',
                  height: '6px',
                  backgroundColor: isActive ? '#ffffff' : 'rgba(255,255,255,0.52)',
                }}
                aria-label={`Go to photo ${realIdx + 1}`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

export interface SwipeableLightboxProps {
  open: boolean;
  photos: string[];
  index: number;
  title?: string;
  renderCaption?: (index: number) => React.ReactNode;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

/**
 * Full-Screen Lightbox Modal with Smooth Finger-Swipe, Mouse Drag, Keyboard Arrows & Thumbnail Strip.
 */
export function SwipeableLightbox({
  open,
  photos,
  index,
  title,
  renderCaption,
  onIndexChange,
  onClose,
}: SwipeableLightboxProps) {
  const validPhotos = photos.filter(Boolean);
  const count = validPhotos.length;
  const safeIdx = count > 0 ? ((index % count) + count) % count : 0;

  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const thumbsContainerRef = useRef<HTMLDivElement>(null);

  const gestureRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startTime: number;
    lastDx: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    startTime: 0,
    lastDx: 0,
  });

  const goTo = useCallback(
    (next: number) => {
      if (count <= 0) return;
      onIndexChange(((next % count) + count) % count);
    },
    [count, onIndexChange]
  );

  // Keyboard navigation
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft' && count > 1) goTo(safeIdx - 1);
      else if (e.key === 'ArrowRight' && count > 1) goTo(safeIdx + 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, count, safeIdx, goTo, onClose]);

  // Keep active thumbnail visible in horizontal strip
  useEffect(() => {
    if (!open || !thumbsContainerRef.current) return;
    const activeThumb = thumbsContainerRef.current.children[safeIdx] as HTMLElement | undefined;
    if (activeThumb) {
      activeThumb.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [open, safeIdx]);

  const finishSwipe = useCallback(() => {
    const g = gestureRef.current;
    if (!g.active) return;
    g.active = false;
    setIsDragging(false);

    if (count > 1) {
      const elapsed = Math.max(1, Date.now() - g.startTime);
      const velocity = Math.abs(g.lastDx) / elapsed;
      if (Math.abs(g.lastDx) > 40 || (Math.abs(g.lastDx) > 18 && velocity > 0.28)) {
        if (g.lastDx < 0) goTo(safeIdx + 1);
        else goTo(safeIdx - 1);
      }
    }
    setDragOffset(0);
  }, [count, goTo, safeIdx]);

  if (!open || count === 0) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    gestureRef.current = {
      active: true,
      startX: e.touches[0].clientX,
      startY: e.touches[0].clientY,
      startTime: Date.now(),
      lastDx: 0,
    };
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const g = gestureRef.current;
    if (!g.active || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - g.startX;
    g.lastDx = dx;
    if (count > 1) setDragOffset(dx);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 || count <= 1) return;
    gestureRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      lastDx: 0,
    };
    setIsDragging(true);

    const onMove = (ev: MouseEvent) => {
      if (!gestureRef.current.active) return;
      const dx = ev.clientX - gestureRef.current.startX;
      gestureRef.current.lastDx = dx;
      setDragOffset(dx);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      finishSwipe();
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between p-3 sm:p-6 select-none"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.94)' }}
      onClick={onClose}
    >
      {/* Top Bar */}
      <div
        className="w-full max-w-5xl mx-auto flex items-center justify-between gap-3 z-20"
        style={{ color: '#ffffff' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0 flex items-center gap-2 text-xs sm:text-sm font-semibold">
          {title && <span className="truncate">{title}</span>}
          <span
            className="px-2.5 py-0.5 rounded-full text-[11px] font-medium shrink-0"
            style={{ backgroundColor: 'rgba(255,255,255,0.14)', color: '#ffffff' }}
          >
            {safeIdx + 1} / {count}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-full cursor-pointer transition-colors"
          style={{ backgroundColor: 'rgba(255,255,255,0.14)', color: '#ffffff' }}
          aria-label="Close Lightbox"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Swipeable Stage */}
      <div
        className="relative flex-1 w-full max-w-5xl mx-auto my-2 sm:my-4 overflow-hidden flex items-center justify-center rounded-xl"
        style={{ touchAction: 'none' }}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={finishSwipe}
        onTouchCancel={finishSwipe}
        onMouseDown={handleMouseDown}
      >
        <div
          className="flex w-full h-full items-center will-change-transform"
          style={{
            transform: `translate3d(calc(-${safeIdx * 100}% + ${dragOffset}px), 0, 0)`,
            transition: isDragging ? 'none' : 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {validPhotos.map((src, idx) => {
            const isNear =
              Math.abs(idx - safeIdx) <= 1 ||
              (safeIdx === 0 && idx === count - 1) ||
              (safeIdx === count - 1 && idx === 0);
            return (
              <div
                key={`${src}-${idx}`}
                className="w-full h-full shrink-0 flex items-center justify-center px-1 sm:px-8"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={title ? `${title} ${idx + 1}` : `Photo ${idx + 1}`}
                  loading={isNear ? 'eager' : 'lazy'}
                  draggable={false}
                  className="max-w-full max-h-[70vh] sm:max-h-[74vh] object-contain rounded-lg shadow-2xl pointer-events-none select-none"
                />
              </div>
            );
          })}
        </div>

        {/* Left / Right Buttons (Optional convenience alongside finger swipe) */}
        {count > 1 && (
          <>
            <button
              type="button"
              onTouchStart={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                goTo(safeIdx - 1);
              }}
              className="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 p-3 rounded-full cursor-pointer items-center justify-center"
              style={{ backgroundColor: 'rgba(255,255,255,0.14)', color: '#ffffff' }}
              aria-label="Previous photo"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onTouchStart={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                goTo(safeIdx + 1);
              }}
              className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 p-3 rounded-full cursor-pointer items-center justify-center"
              style={{ backgroundColor: 'rgba(255,255,255,0.14)', color: '#ffffff' }}
              aria-label="Next photo"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Bottom Caption + Touch-Scrollable Thumbnail Strip */}
      <div
        className="w-full max-w-5xl mx-auto space-y-2.5 z-20"
        onClick={(e) => e.stopPropagation()}
      >
        {renderCaption && (
          <div className="text-center text-xs sm:text-sm" style={{ color: 'rgba(255,255,255,0.88)' }}>
            {renderCaption(safeIdx)}
          </div>
        )}

        {count > 1 && (
          <div
            ref={thumbsContainerRef}
            className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto py-1 px-1"
            style={{ touchAction: 'pan-x', scrollbarWidth: 'none' }}
          >
            {validPhotos.map((src, idx) => {
              const active = idx === safeIdx;
              return (
                <button
                  key={`${src}-thumb-${idx}`}
                  type="button"
                  onClick={() => goTo(idx)}
                  className="w-14 h-10 sm:w-16 sm:h-12 rounded-md overflow-hidden shrink-0 cursor-pointer transition-all"
                  style={{
                    opacity: active ? 1 : 0.45,
                    border: active ? '2px solid #ffffff' : '1px solid rgba(255,255,255,0.2)',
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt=""
                    loading="lazy"
                    draggable={false}
                    className="w-full h-full object-cover pointer-events-none"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
