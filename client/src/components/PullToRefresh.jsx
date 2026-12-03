import { useState, useRef, useCallback, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';

export default function PullToRefresh({ onRefresh, children }) {
  const [visual, setVisual] = useState({ dist: 0, refreshing: false });
  const startY = useRef(0);
  const pulling = useRef(false);
  const dist = useRef(0);
  const busy = useRef(false);
  const onRefreshRef = useRef(onRefresh);
  const containerRef = useRef(null);
  const touchTarget = useRef(null);

  const THRESHOLD = 60;

  onRefreshRef.current = onRefresh;

  const isScrollableParent = useCallback((el) => {
    while (el && el !== containerRef.current) {
      const style = window.getComputedStyle(el);
      const overflowY = style.overflowY;
      if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight) {
        if (el.scrollTop > 1) return true;
      }
      el = el.parentElement;
    }
    return false;
  }, []);

  const isScrolledToTop = useCallback(() => {
    const el = containerRef.current;
    if (!el) return true;
    let parent = el.parentElement;
    while (parent) {
      if (parent.scrollTop > 1) return false;
      parent = parent.parentElement;
    }
    return document.documentElement.scrollTop <= 1 && document.body.scrollTop <= 1;
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    function onTouchStart(e) {
      if (busy.current) return;
      touchTarget.current = e.target;
      if (isScrollableParent(e.target)) return;
      if (!isScrolledToTop()) return;
      startY.current = e.touches[0].clientY;
      pulling.current = true;
      dist.current = 0;
    }

    function onTouchMove(e) {
      if (!pulling.current || busy.current) return;
      const dy = e.touches[0].clientY - startY.current;
      if (dy < 0) {
        pulling.current = false;
        dist.current = 0;
        setVisual({ dist: 0, refreshing: false });
        return;
      }
      if (dy > 5) {
        e.preventDefault();
        dist.current = Math.min(dy * 0.45, 110);
        setVisual({ dist: dist.current, refreshing: false });
      }
    }

    async function onTouchEnd() {
      if (!pulling.current || busy.current) {
        return;
      }
      pulling.current = false;
      const d = dist.current;
      dist.current = 0;

      if (d >= THRESHOLD) {
        busy.current = true;
        setVisual({ dist: 50, refreshing: true });
        try {
          await onRefreshRef.current();
        } catch {}
        await new Promise(r => setTimeout(r, 600));
        busy.current = false;
        setVisual({ dist: 0, refreshing: false });
      } else {
        setVisual({ dist: 0, refreshing: false });
      }
    }

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [isScrolledToTop, isScrollableParent]);

  const { dist: d, refreshing } = visual;
  const showDist = refreshing ? 50 : d;
  const isActive = d > 0 || refreshing;

  return (
    <div ref={containerRef} style={{ position: 'relative', minHeight: '100%' }}>
      {isActive && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          display: 'flex', justifyContent: 'center', alignItems: 'center',
          height: showDist, overflow: 'hidden',
          transition: pulling.current ? 'none' : 'height 0.3s ease',
          zIndex: 10,
        }}>
          <div style={{
            width: 38, height: 38, borderRadius: '50%',
            background: '#fff',
            boxShadow: '0 2px 10px rgba(0,0,0,0.13)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <RefreshCw
              size={20}
              style={{
                color: d >= THRESHOLD || refreshing ? '#22c55e' : 'var(--primary)',
                transform: `rotate(${refreshing ? 0 : d * 3.5}deg)`,
                animation: refreshing ? 'spin 0.7s linear infinite' : 'none',
              }}
            />
          </div>
        </div>
      )}
      <div style={{
        transform: isActive ? `translateY(${showDist}px)` : 'none',
        transition: pulling.current ? 'none' : 'transform 0.3s ease',
      }}>
        {children}
      </div>
    </div>
  );
}
