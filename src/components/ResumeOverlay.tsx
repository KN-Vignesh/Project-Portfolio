import React, { useEffect, useRef } from 'react';
import { SITE_CONTENT } from '../content/content';
import { useGarageStore } from '../store/useGarageStore';
import { garageAudio } from '../utils/audio';

export const ResumeOverlay: React.FC = () => {
  const resumeOpen = useGarageStore((s) => s.resumeOpen);
  const setResumeOpen = useGarageStore((s) => s.setResumeOpen);
  const openCaseStudy = useGarageStore((s) => s.openCaseStudy);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!resumeOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const items = () => Array.from(overlayRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]') ?? []);
    items()[0]?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        garageAudio.playTick();
        setResumeOpen(false);
      } else if (e.key === 'Tab') {
        const focusable = items();
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [resumeOpen, setResumeOpen]);

  if (!resumeOpen) return null;

  const { resume, caseStudies } = SITE_CONTENT;

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label="Vignesh K N — Engineering Resume & Dossier"
      data-testid="resume-overlay"
      className="fixed inset-0 z-50 bg-[#070605]/95 overflow-y-auto safe-viewport"
    >
      <div className="max-w-5xl mx-auto py-4 sm:py-8">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#B8962E]/35 pb-4 mb-6">
          <div>
            <span className="font-garage-mono text-[11px] text-[#B8962E] block">
              Experience &amp; background
            </span>
            <h2 className="font-garage-display text-3xl sm:text-5xl text-[#EDE6D8] tracking-wide mt-1">
              {resume.name}{' '}
              <span className="font-garage-serif italic font-normal text-[#B8962E] text-2xl sm:text-4xl">
                — {resume.title}
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href={resume.pdfDownloadUrl}
              download="Vignesh_K_N_Resume.pdf"
              onClick={() => garageAudio.playTick(1320)}
              className="gold-hairline-btn px-4 py-2.5 font-garage-mono text-xs bg-[#B8962E]/20 border-[#B8962E] text-[#EDE6D8] inline-flex items-center gap-2"
            >
              <span>DOWNLOAD PDF</span>
            </a>
            <button
              type="button"
              data-testid="close-resume-btn"
              onClick={() => {
                garageAudio.playTick();
                setResumeOpen(false);
              }}
              className="gold-hairline-btn px-4 py-2.5 font-garage-mono text-xs text-[#EDE6D8] cursor-pointer"
            >
              {SITE_CONTENT.ui.closeButton} [ESC]
            </button>
          </div>
        </div>

        {/* Summary & Direct Contact Links */}
        <div className="garage-panel p-5 sm:p-6 mb-6">
          <p className="text-sm sm:text-base text-[#EDE6D8] leading-relaxed mb-4">
            {resume.summary}
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-[#B8962E]/20 font-garage-mono text-xs">
            <a
              href={`mailto:${resume.email}`}
              className="text-[#B8962E] hover:underline py-1"
            >
              {resume.email}
            </a>
            <span className="text-[#9A9384]">·</span>
            <a
              href={resume.github}
              target="_blank"
              rel="noreferrer"
              className="text-[#EDE6D8] hover:text-[#B8962E] py-1"
            >
              GITHUB // KN-VIGNESH
            </a>
            <span className="text-[#9A9384]">·</span>
            <a
              href={resume.linkedin}
              target="_blank"
              rel="noreferrer"
              className="text-[#EDE6D8] hover:text-[#B8962E] py-1"
            >
              LINKEDIN // VIGNESH-K-N
            </a>
          </div>
        </div>

        {/* Two-column layout: Experience + Skills/Education */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-garage-mono text-xs text-[#B8962E] border-b border-[#B8962E]/25 pb-2">
              PRODUCTION EXPERIENCE (4+ YEARS)
            </h3>
            {resume.experience.map((exp, idx) => (
              <div key={idx} className="garage-panel-raised p-4 sm:p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                  <h4 className="font-garage-sans font-semibold text-base text-[#EDE6D8]">
                    {exp.role} — <span className="text-[#B8962E]">{exp.company}</span>
                  </h4>
                  <span className="font-garage-mono text-[11px] text-[#9A9384]">
                    {exp.period}
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#9A9384] list-disc list-inside">
                  {exp.highlights.map((bullet, bIdx) => (
                    <li key={bIdx} className="text-[#EDE6D8]/90 leading-relaxed">
                      {bullet}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            <h3 className="font-garage-mono text-xs text-[#B8962E] border-b border-[#B8962E]/25 pb-2">
              TECHNICAL STACK &amp; CREDENTIALS
            </h3>
            {resume.skillGroups.map((group) => (
              <div key={group.category} className="garage-panel-raised p-4">
                <div className="font-garage-mono text-[11px] text-[#B8962E] mb-2">
                  {group.category}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {group.skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-2 py-1 text-xs bg-[#070605] border border-[#B8962E]/25 text-[#EDE6D8]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}

            <div className="garage-panel-raised p-4">
              <div className="font-garage-mono text-[11px] text-[#B8962E] mb-1">
                EDUCATION &amp; CERTIFICATIONS
              </div>
              <p className="text-xs text-[#EDE6D8] font-medium">
                {resume.education.degree} — {resume.education.institution} ({resume.education.year})
              </p>
              <ul className="mt-2 space-y-1 text-xs text-[#9A9384]">
                {resume.certifications.map((cert) => (
                  <li key={cert}>• {cert}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* All 9 Case Studies Quick Index */}
        <div>
          <h3 className="font-garage-mono text-xs text-[#B8962E] border-b border-[#B8962E]/25 pb-2 mb-4">
            9 CASE STUDIES (CLICK TO INSPECT AT WORKSTATION)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {caseStudies.map((cs) => (
              <button
                key={cs.slug}
                type="button"
                onClick={() => {
                  garageAudio.playTick();
                  setResumeOpen(false);
                  openCaseStudy(cs.slug);
                }}
                className="garage-panel-raised p-4 text-left hover:border-[#B8962E] transition-colors cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between font-garage-mono text-[10px] text-[#9A9384] mb-1">
                    <span>CASE // {cs.number}</span>
                    <span className="text-[#B8962E]">{cs.metric}</span>
                  </div>
                  <div className="font-garage-sans font-semibold text-sm text-[#EDE6D8] mb-1">
                    {cs.title}
                  </div>
                  <p className="text-xs text-[#9A9384] line-clamp-2">{cs.problem}</p>
                </div>
                <div className="mt-3 pt-2 border-t border-[#B8962E]/15 font-garage-mono text-[10px] text-[#B8962E]">
                  OPEN CASE STUDY →
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
