import { useEffect, useRef } from 'react';

export default function WaveDivider({ className = '' }) {
  const waveRef = useRef(null);

  useEffect(() => {
    let frame = 0;
    const updateRise = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const node = waveRef.current;
        if (!node) return;
        const bounds = node.getBoundingClientRect();
        const progress = Math.max(0, Math.min(1, (window.innerHeight - bounds.top) / (window.innerHeight + bounds.height)));
        node.style.setProperty('--water-rise', `${progress * 5}px`);
      });
    };

    updateRise();
    window.addEventListener('scroll', updateRise, { passive: true });
    window.addEventListener('resize', updateRise);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', updateRise);
      window.removeEventListener('resize', updateRise);
    };
  }, []);

  return (
    <svg
      ref={waveRef}
      className={`decorative-wave ${className}`}
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        className="wave-layer wave-layer--back"
        fill="var(--accent-2)"
        fillOpacity=".22"
        d="M0 52 C180 18 290 90 480 56 S790 18 960 54 1260 92 1440 48 V120 H0Z"
      />
      <path
        className="wave-layer wave-layer--middle"
        fill="var(--accent)"
        fillOpacity=".16"
        d="M0 74 C180 108 310 30 500 68 S820 104 1000 66 1260 34 1440 76 V120 H0Z"
      />
      <path
        className="wave-layer wave-layer--front"
        fill="var(--surface)"
        fillOpacity=".82"
        d="M0 88 C170 54 330 116 520 84 S830 52 1000 88 1270 114 1440 82 V120 H0Z"
      />
    </svg>
  );
}
