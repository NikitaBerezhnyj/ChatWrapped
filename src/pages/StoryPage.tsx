import { Download, Loader, Pause, Play, Share2, X } from "lucide-react";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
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

  const { canShare, isSharing, notice, share, dismissNotice } = useSlideShare(formatters, theme);

  const shareLabel = canShare ? "Share this slide" : "Save this slide as an image";

  const [activeIndex, setActiveIndex] = useState(0);
  const [enterFrom, setEnterFrom] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const storyRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const announcedIndexRef = useRef(-1);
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

      setIsPaused(false);
      setEnterFrom(index < activeIndex ? -1 : 1);
      setActiveIndex(index);
      setHasStarted(index > 0);
    },
    [activeIndex, slides.length]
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
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        next();
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        previous();
      }

      const isOnControl =
        event.target instanceof Element && event.target.closest("button, a, input") !== null;

      if (event.code === "Space" && !isOnControl) {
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

  useEffect(dismissNotice, [activeIndex, dismissNotice]);

  // Runs on open and after every slide change: the button that had focus may be gone.
  useEffect(() => {
    const story = storyRef.current;

    if (story && !story.contains(document.activeElement)) {
      story.focus({ preventScroll: true });
    }
  }, [activeIndex]);

  useEffect(() => {
    if (announcedIndexRef.current === activeIndex) {
      return;
    }

    announcedIndexRef.current = activeIndex;

    const titleText = getTitleText(viewportRef.current?.querySelector("h1, h2"));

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

  const isTimed = hasStarted && !isFirstSlide && !isLastSlide;

  function getProgressState(index: number): "done" | "playing" | undefined {
    if (index < activeIndex) {
      return "done";
    }

    return index === activeIndex && isTimed ? "playing" : undefined;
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
        <div className={styles.story} ref={storyRef} tabIndex={-1}>
          <div className={styles.progress} data-paused={isPaused || undefined}>
            {slides.map((slide, index) => (
              <div className={styles.progressTrack} key={slide.id}>
                <div
                  className={styles.progressFill}
                  data-state={getProgressState(index)}
                  onAnimationEnd={next}
                />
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

          <div
            className={styles.slideViewport}
            key={activeSlide.id}
            ref={viewportRef}
            style={{ "--enter-from": enterFrom } as CSSProperties}
          >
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
