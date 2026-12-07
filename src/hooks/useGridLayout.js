import { useEffect, useState } from 'react';

function measureGrid() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  // Leave room for the header, search, captions, footer, and wrapped pagination.
  const horizontalInset = Math.min(64, Math.max(16, width * 0.04));
  const columns = Math.max(1, Math.floor((width - horizontalInset) / 145));
  const rows = Math.max(1, Math.floor((height - 206) / 106));
  return { columns, rows };
}

export function useGridLayout() {
  const [layout, setLayout] = useState(measureGrid);

  useEffect(() => {
    function resize() {
      const next = measureGrid();
      setLayout(current => current.columns === next.columns && current.rows === next.rows ? current : next);
    }

    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  return layout;
}
