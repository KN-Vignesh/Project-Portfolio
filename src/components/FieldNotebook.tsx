import React, { useEffect, useRef } from 'react';
import { SITE_CONTENT, TimelineDot } from '../content/content';

interface FieldNotebookProps {
  entry: TimelineDot;
  onSelect: (id: number) => void;
  onClose: () => void;
  onResume: () => void;
}

export function FieldNotebook({ entry, onSelect, onClose, onResume }: FieldNotebookProps) {
  const entryIndex = SITE_CONTENT.timelineDots.findIndex((item) => item.id === entry.id);
  const storyRef = useRef<HTMLElement | null>(null);
  const previousEntryId = useRef(entry.id);

  useEffect(() => {
    if (previousEntryId.current !== entry.id && window.matchMedia('(max-width: 640px)').matches) {
      storyRef.current?.focus();
    }
    previousEntryId.current = entry.id;
  }, [entry.id]);

  return (
    <section aria-label="Field notebook" data-testid="station-notebook" data-garage-station className="pointer-events-auto my-auto garage-notebook">
      <div className="garage-notebook-spread">
        <div className="garage-notebook-page garage-notebook-index">
          <span className="garage-notebook-kicker">Vignesh K N / Vol. 01</span>
          <h2 tabIndex={-1}>Field notes.</h2>
          <p className="garage-notebook-intro">A few dots along the way.<br />Select one to read the story.</p>
          <nav aria-label="Notebook entries" className="garage-notebook-map">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <polyline points={SITE_CONTENT.timelineDots.map((item) => `${item.x},${item.y}`).join(' ')} />
            </svg>
            {SITE_CONTENT.timelineDots.map((item, index) => (
              <button
                type="button"
                key={item.id}
                aria-label={`Read entry ${index + 1}: ${item.title}`}
                aria-pressed={item.id === entry.id}
                aria-controls="garage-notebook-story"
                title={`${item.year} / ${item.title}`}
                style={{ left: `${item.x}%`, top: `${item.y}%` }}
                onClick={() => onSelect(item.id)}
              >
                <span>{String(index + 1).padStart(2, '0')}</span>
              </button>
            ))}
          </nav>
          <div className="garage-notebook-index-footer">
            <span>2015 — Next</span>
            <span>Ideas become systems.</span>
          </div>
        </div>
        <div className="garage-notebook-page garage-notebook-entry">
          <div className="garage-notebook-page-header">
            <span className="garage-notebook-kicker">{entry.category} / {entry.year}</span>
            <button type="button" aria-label="Close notebook" title="Close notebook (Esc)" onClick={onClose}>×</button>
          </div>
          <article ref={storyRef} id="garage-notebook-story" tabIndex={-1} aria-live="polite" aria-atomic="true">
            <span className="garage-notebook-year">{entry.year}</span>
            <h3>{entry.title}</h3>
            <p>{entry.caption}</p>
          </article>
          <div className="garage-notebook-pagination">
            <button
              type="button"
              aria-label="Previous notebook entry"
              disabled={entryIndex === 0}
              onClick={() => onSelect(SITE_CONTENT.timelineDots[entryIndex - 1].id)}
            >← Previous</button>
            <span>{String(entryIndex + 1).padStart(2, '0')} / {SITE_CONTENT.timelineDots.length}</span>
            <button
              type="button"
              aria-label="Next notebook entry"
              disabled={entryIndex === SITE_CONTENT.timelineDots.length - 1}
              onClick={() => onSelect(SITE_CONTENT.timelineDots[entryIndex + 1].id)}
            >Next →</button>
          </div>
          <button type="button" className="garage-notebook-resume" onClick={onResume}>
            Experience &amp; full resume <span aria-hidden="true">↗</span>
          </button>
        </div>
      </div>
    </section>
  );
}
