import { Children, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
export default function Carousel({ label, children }: { label: string; children: ReactNode }) {
  const viewport = useRef<HTMLDivElement>(null),
    count = Children.count(children),
    [active, setActive] = useState(0);
  const move = (index: number) => {
    const next = Math.max(0, Math.min(count - 1, index));
    setActive(next);
    viewport.current?.children[next]?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'start',
    });
  };
  const dotMove = (dot: number) => {
    if (dot === active % 2) return;
    move(Math.min(count - 1, active + 1));
  };
  return (
    <div className="carousel" role="region" aria-label={label}>
      <div
        className="carousel-track"
        ref={viewport}
        onScroll={(e) => {
          const el = e.currentTarget;
          setActive(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
      >
        {Children.map(children, (child, i) => (
          <div className="carousel-slide" key={i}>
            {child}
          </div>
        ))}
      </div>
      <div className="carousel-controls">
        <button
          aria-label={`Previous ${label}`}
          disabled={active === 0 || count < 2}
          onClick={() => move(active - 1)}
        >
          <ChevronLeft size={15} />
        </button>
        <div className="carousel-dots">
          {[0, 1].map((i) => (
            <button
              key={i}
              className={i === active % 2 ? 'active' : ''}
              aria-label={`Show adjacent ${label} item ${i + 1}`}
              disabled={count < 2 || i === active % 2}
              onClick={() => dotMove(i)}
            />
          ))}
        </div>
        <span>
          {count ? active + 1 : 0} / {count}
        </span>
        <button
          aria-label={`Next ${label}`}
          disabled={active >= count - 1 || count < 2}
          onClick={() => move(active + 1)}
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}
