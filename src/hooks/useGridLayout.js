import { useEffect, useState } from 'react';

function measureGrid() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const columns = width < 600 ? 2 : width < 900 ? 4 : 6;
  const rows = height < 570 ? 1 : height < 740 ? 2 : 3;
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
