import { useState, useRef, useCallback, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';

export default function PullToRefresh({ onRefresh, children }) {
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(0);
  const isPulling = useRef(false);
  const pullDistRef = useRef(0);
  const refreshingRef = useRef(false);
  const onRefreshRef = useRef(onRefresh);
  const containerRef = useRef(null);

  const THRESHOLD = 70;

  onRefreshRef.current = onRefresh;

  useEffect(() => {
    refreshingRef.current = refreshing;
  }, [refreshing]);

  const isAtTop = useCallback(() => {
    let el = containerRef.current;
    while (el) {
      const style = window.getComputedStyle(el);
      if (style.overflowY === 'auto' || style.overflowY === 'scroll') {
        return el.scrollTop <= 1;
      }
      el = el.parentElement;
    }
    return document.documentElement.scrollTop <= 1;
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleStart = (e) => {
      if (refreshingRef.current) return;
      if (isAtTop()) {
        startY.current = e.touches[0].clientY;
        isPulling.current = true;
      }
    };

    const handleMove = (e) => {
      if (!isPulling.current || refreshingRef.current) return;
      if (!isAtTop()) {
        isPulling.current = false;
        pullDistRef.current = 0;
        setPullDistance(0);
        return;
      }
      const diff = e.touches[0].clientY - startY.current;
      if (diff > 10) {
        e.preventDefault();
        const dist = Math.min(diff * 0.4, 100);
        pullDistRef.current = dist;
        setPullDistance(dist);
      } else if (diff < 0) {
        isPulling.current = false;
        pullDistRef.current = 0;
        setPullDistance(0);
      }
    };

    const handleEnd = async () => {
      if (!isPulling.current) return;
      isPulling.current = false;
      const dist = pullDistRef.current;
      if (dist >= THRESHOLD && !refreshingRef.current) {
        setRefreshing(true);
        refreshingRef.current = true;
        pullDistRef.current = 45;
        setPullDistance(45);
        try {
          await onRefreshRef.current();
        } catch {}
        await new Promise(r => setTimeout(r, 500));
        setRefreshing(false);
        refreshingRef.current = false;
      }
      pullDistRef.current = 0;
      setPullDistance(0);
    };

    el.addEventListener('touchstart', handleStart, { passive: true });
    el.addEventListener('touchmove', handleMove, { passive: false });
    el.addEventListener('touchend', handleEnd, { passive: true });
    return () => {
      el.removeEventListener('touchstart', handleStart);
      el.removeEventListener('touchmove', handleMove);
      el.removeEventListener('touchend', handleEnd);
    };
  }, [isAtTop]);

  return (
    <div ref={containerRef} style={{ position: 'relative', minHeight: '100%' }}>
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: pullDistance > 0 || refreshing ? Math.max(pullDistance, refreshing ? 45 : 0) : 0,
        overflow: 'hidden',
        transition: isPulling.current ? 'none' : 'height 0.3s ease',
        zIndex: 10,
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: '50%',
          background: '#fff',
          boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <RefreshCw
            size={20}
            style={{
              color: pullDistance >= THRESHOLD || refreshing ? '#22c55e' : 'var(--primary)',
              transform: `rotate(${refreshing ? 0 : pullDistance * 4}deg)`,
              animation: refreshing ? 'spin 0.8s linear infinite' : 'none',
              transition: refreshing ? 'none' : 'color 0.2s',
            }}
          />
        </div>
      </div>
      <div style={{
        transform: `translateY(${pullDistance > 0 || refreshing ? Math.max(pullDistance, refreshing ? 45 : 0) : 0}px)`,
        transition: isPulling.current ? 'none' : 'transform 0.3s ease',
      }}>
        {children}
      </div>
    </div>
  );
}
