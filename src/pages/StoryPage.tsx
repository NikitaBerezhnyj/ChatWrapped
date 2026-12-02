import { Download, Loader, Pause, Play, Share2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Notice } from "../components/Notice";
import { SlideRenderer } from "../components/SlideRenderer";
import type { PreparedPresentation } from "../core/presentation";
import { useSlideShare } from "../hooks/useSlideShare";
import type { ThemeId } from "../themes/themes";
import styles from "./StoryPage.module.css";

interface StoryPageProps {
  presentation: PreparedPresentation;
  theme: ThemeId;
  onClose: () => void;
}

const SLIDE_DURATION = 8_000;
const TICK_INTERVAL = 50;
const LONG_PRESS_DELAY = 350;
const SWIPE_THRESHOLD = 60;

function getTitleText(title: Element | null | undefined): string {
  if (!title) {
    return "";
  }

  const lines = title.children.length ? Array.from(title.children) : [title];

  return lines
    .map(line => line.textContent)
    .join(" ")
    .trim();
}

function StoryPage({ presentation, theme, onClose }: StoryPageProps) {
  const { slides } = presentation.data;
  const { formatters } = presentation;

  const { canShare, isSharing, notice, share } = useSlideShare(formatters, theme);

  const shareLabel = canShare ? "Share this slide" : "Save this slide as an image";

  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const elapsedRef = useRef(0);
  const viewportRef = useRef<HTMLDivElement>(null);
  const announcedIndexRef = useRef(activeIndex);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);
  const suppressClickRef = useRef(false);

  const isFirstSlide = activeIndex === 0;
  const isLastSlide = activeIndex === slides.length - 1;

  const goTo = useCallback(
    (index: number) => {
      if (index < 0 || index >= slides.length) {
        return;
      }

      elapsedRef.current = 0;
      setProgress(0);
      setIsPaused(false);
      setActiveIndex(index);
      setHasStarted(index > 0);
    },
    [slides.length]
  );

  const next = useCallback(() => {
    if (isLastSlide) {
      return;
    }

    goTo(activeIndex + 1);
  }, [activeIndex, goTo, isLastSlide]);

  const previous = useCallback(() => {
    if (activeIndex > 0) {
      goTo(activeIndex - 1);
    }
  }, [activeIndex, goTo]);

  const replay = useCallback(() => {
    goTo(0);
  }, [goTo]);

  const togglePause = useCallback(() => {
    if (!isFirstSlide && !isLastSlide) {
      setIsPaused(current => !current);
    }
  }, [isFirstSlide, isLastSlide]);

  useEffect(() => {
    if (!hasStarted || isPaused || isFirstSlide || isLastSlide) {
      return;
    }

    const interval = window.setInterval(() => {
      elapsedRef.current += TICK_INTERVAL;

      if (elapsedRef.current >= SLIDE_DURATION) {
        next();
        return;
      }

      setProgress(elapsedRef.current / SLIDE_DURATION);
    }, TICK_INTERVAL);

    return () => window.clearInterval(interval);
  }, [hasStarted, isPaused, isFirstSlide, isLastSlide, next]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        next();
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        previous();
      }

      if (event.code === "Space") {
        event.preventDefault();
        togglePause();
      }

      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [next, previous, togglePause, onClose]);

  useEffect(() => {
    if (announcedIndexRef.current === activeIndex) {
      return;
    }

    announcedIndexRef.current = activeIndex;

    const titleText = getTitleText(viewportRef.current?.querySelector("h2"));

    setAnnouncement(`Slide ${activeIndex + 1} of ${slides.length}. ${titleText}`.trim());
  }, [activeIndex, slides.length]);

  function clearLongPressTimer() {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  const cancelGesture = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }

    pointerStartRef.current = null;

    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      setIsPaused(false);
    }
  }, []);

  useEffect(() => {
    window.addEventListener("blur", cancelGesture);

    return () => window.removeEventListener("blur", cancelGesture);
  }, [cancelGesture]);

  function handlePointerDown(event: React.PointerEvent<HTMLElement>) {
    if (!event.isPrimary) {
      return;
    }

    pointerStartRef.current = {
      x: event.clientX,
      y: event.clientY
    };

    longPressTriggeredRef.current = false;

    if (isFirstSlide || isLastSlide || !hasStarted) {
      return;
    }

    clearLongPressTimer();

    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      setIsPaused(true);
    }, LONG_PRESS_DELAY);
  }

  function handlePointerUp(event: React.PointerEvent<HTMLElement>) {
    if (!event.isPrimary) {
      return;
    }

    clearLongPressTimer();

    const start = pointerStartRef.current;
    pointerStartRef.current = null;

    if (!start) {
      return;
    }

    if (longPressTriggeredRef.current) {
      setIsPaused(false);
      suppressClickRef.current = true;
      longPressTriggeredRef.current = false;
      return;
    }

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;

    if (Math.abs(deltaX) > SWIPE_THRESHOLD && Math.abs(deltaX) > Math.abs(deltaY)) {
      suppressClickRef.current = true;

      if (deltaX < 0) {
        next();
      } else {
        previous();
      }
    }
  }

  function handleNavigationClick(direction: "previous" | "next") {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }

    if (direction === "previous") {
      previous();
    } else {
      next();
    }
  }

  function getProgressWidth(index: number): string {
    if (index < activeIndex) {
      return "100%";
    }

    if (index === activeIndex) {
      return `${Math.max(0, Math.min(1, progress)) * 100}%`;
    }

    return "0%";
  }

  const activeSlide = slides[activeIndex];

  if (!activeSlide) {
    return null;
  }

  return (
    <>
      <main
        className={styles.viewer}
        data-story-theme={theme}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={cancelGesture}
      >
        <div className={styles.story}>
          <div className={styles.progress}>
            {slides.map((slide, index) => (
              <div className={styles.progressTrack} key={slide.id}>
                <div className={styles.progressFill} style={{ width: getProgressWidth(index) }} />
              </div>
            ))}
          </div>

          <header className={styles.header}>
            <span className={styles.brand}>CHAT WRAPPED</span>

            <div className={styles.headerActions}>
              <button
                className={styles.iconButton}
                type="button"
                aria-label={shareLabel}
                title={shareLabel}
                disabled={isSharing}
                onClick={() => void share(activeSlide)}
              >
                {isSharing && <Loader className={styles.spinner} width={18} />}
                {!isSharing && canShare && <Share2 width={18} />}
                {!isSharing && !canShare && <Download width={18} />}
              </button>

              <button
                className={styles.iconButton}
                type="button"
                aria-label={isPaused ? "Resume story" : "Pause story"}
                disabled={isFirstSlide || isLastSlide}
                onClick={togglePause}
              >
                {isPaused ? <Play width={18} /> : <Pause width={18} />}
              </button>

              <button
                className={styles.iconButton}
                type="button"
                aria-label="Close story"
                onClick={onClose}
              >
                <X width={18} />
              </button>
            </div>
          </header>

          <div className={styles.slideViewport} key={activeSlide.id} ref={viewportRef}>
            <SlideRenderer
              slide={activeSlide}
              formatters={formatters}
              onNext={next}
              onReplay={replay}
            />
          </div>

          <p className={styles.srOnly} aria-live="polite">
            {announcement}
          </p>

          {isPaused && <div className={styles.pausedIndicator}>PAUSED</div>}

          <div className={styles.navigation}>
            <button
              className={styles.navigationZone}
              type="button"
              aria-label="Previous slide"
              onClick={() => handleNavigationClick("previous")}
            />
            <button
              className={styles.navigationZone}
              type="button"
              aria-label="Next slide"
              onClick={() => handleNavigationClick("next")}
            />
          </div>

          <footer className={styles.footer}>
            <span>{String(activeIndex + 1).padStart(2, "0")}</span>
            <span>{String(slides.length).padStart(2, "0")}</span>
          </footer>
        </div>
      </main>
      {notice && <Notice {...notice} />}
    </>
  );
}

export default StoryPage;
