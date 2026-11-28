'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export default function Home() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [settings, setSettings] = useState(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const pageRef = useRef(null);
  const videoRef = useRef(null);

  useEffect(() => {
    api('/platform/subjects').then((d) => setSubjects(d.subjects)).catch(() => {});
    api('/platform/settings').then((d) => setSettings(d.settings)).catch(() => {});
  }, []);

  // Scroll-triggered reveal animations via IntersectionObserver
  useEffect(() => {
    const root = pageRef.current;
    if (!root) return;

    const nodes = root.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
      nodes.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    nodes.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [subjects.length]);

  // Subtle scroll progress bar + hero video parallax
  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const y = window.scrollY || 0;
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        setScrollProgress(Math.min(100, Math.max(0, (y / max) * 100)));
        if (videoRef.current) {
          const shift = Math.min(120, y * 0.22);
          videoRef.current.style.transform = `translate3d(0, ${shift}px, 0) scale(1.06)`;
        }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const totalSimulations = subjects.reduce((sum, s) => sum + (s._count?.simulations || 0), 0);

  return (
    <div ref={pageRef} className="hm-page">
      {/* Subtle Top Scroll Progress Hairline */}
      <div className="hm-scroll-bar" aria-hidden="true">
        <div className="hm-scroll-fill" style={{ width: `${scrollProgress}%` }} />
      </div>

      {/* Full-Viewport Video Hero */}
      <section className="hm-hero">
        <video
          ref={videoRef}
          className="hm-video"
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          aria-hidden="true"
        >
          <source src="/simulation-vid1.mp4" type="video/mp4" />
        </video>
        <div className="hm-video-veil" aria-hidden="true" />

        <div className="hm-hero-grid">
          <div className="hm-hero-left">
            <div className="hm-meta-line hm-enter" style={{ '--d': '0ms' }}>
              <span>SimulationsGH</span>
              <span className="hm-meta-sep">/</span>
              <span>
                {settings?.mode === 'PAID'
                  ? `GH₵${settings.priceGhs} per ${settings.billingDays} days`
                  : 'Open Academic Access'}
              </span>
            </div>

            <h1 className="hm-display hm-enter" style={{ '--d': '90ms' }}>
              Work through real business cases, <em>the way exams actually work.</em>
            </h1>

            <p className="hm-intro hm-enter" style={{ '--d': '180ms' }}>
              Read financial tables, write or type your own mathematical working on lined paper, and defend your decisions — built for Marketing, Finance, Accounting, and Management students.
            </p>

            <div className="hm-actions hm-enter" style={{ '--d': '260ms' }}>
              <Link className="hm-primary-btn" href={user ? '/simulations' : '/signup'}>
                <span>{user ? 'Open dashboard' : 'Start practising'}</span>
                <span className="hm-arrow" aria-hidden="true">→</span>
              </Link>
              {!user ? (
                <Link className="hm-text-link" href="/login">
                  Already have an account? Sign in
                </Link>
              ) : (
                <a className="hm-text-link" href="#catalog">
                  Browse subjects ↓
                </a>
              )}
            </div>
          </div>

          <div className="hm-hero-right hm-enter" style={{ '--d': '340ms' }}>
            <div className="hm-hero-stat">
              <span className="hm-hero-stat-val">{subjects.length || 4}</span>
              <span className="hm-hero-stat-lbl">Academic disciplines</span>
            </div>
            <div className="hm-hero-stat">
              <span className="hm-hero-stat-val">{totalSimulations || 1}+</span>
              <span className="hm-hero-stat-lbl">Published simulations</span>
            </div>
            <div className="hm-hero-stat">
              <span className="hm-hero-stat-val">19</span>
              <span className="hm-hero-stat-lbl">Audit Lab metrics</span>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Statement */}
      <section className="hm-band">
        <div className="hm-wrap hm-statement-grid">
          <div className="hm-col-label" data-reveal style={{ '--d': '0ms' }}>
            Why paper-first
          </div>
          <div className="hm-statement-copy">
            <p className="hm-statement-lead" data-reveal style={{ '--d': '80ms' }}>
              Most online platforms turn quantitative coursework into multiple-choice guessing. SimulationsGH gives students the case tables and a blank ruled sheet — so they derive the formula, substitute the figures, and arrive at the answer themselves.
            </p>
            <div className="hm-pillars-inline">
              <div data-reveal style={{ '--d': '120ms' }}>
                <strong>Independent working sheet</strong>
                <span>Type anywhere or write with mouse, touch, or stylus across multiple pages.</span>
              </div>
              <div data-reveal style={{ '--d': '210ms' }}>
                <strong>Server-verified precision</strong>
                <span>Answers are checked on the server with rounding rules, unlocking full solutions only after submission.</span>
              </div>
              <div data-reveal style={{ '--d': '300ms' }}>
                <strong>Boardroom decision rounds</strong>
                <span>Allocate budgets across rounds and submit an executive memo with your Student ID.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Hairline Subjects Catalog */}
      <section id="catalog" className="hm-band hm-band-tint">
        <div className="hm-wrap">
          <div className="hm-catalog-head" data-reveal style={{ '--d': '0ms' }}>
            <span className="hm-col-label">Course Catalog</span>
            <h2 className="hm-section-title">Available subjects</h2>
          </div>

          <div className="hm-catalog-list">
            {subjects.map((s, idx) => (
              <Link
                key={s.id}
                href={user ? `/simulations?subject=${s.slug}` : '/login'}
                className="hm-catalog-row"
                data-reveal
                style={{ '--d': `${idx * 70}ms` }}
              >
                <span className="hm-catalog-idx">{String(idx + 1).padStart(2, '0')}</span>
                <span className="hm-catalog-name">{s.name}</span>
                <span className="hm-catalog-desc">{s.description}</span>
                <span className="hm-catalog-count">
                  {s._count.simulations} {s._count.simulations === 1 ? 'simulation' : 'simulations'}
                </span>
                <span className="hm-catalog-arrow" aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Two-Column Audience Split (Students / Lecturers) */}
      <section className="hm-band">
        <div className="hm-wrap hm-audience-grid">
          <div className="hm-audience-col" data-reveal style={{ '--d': '0ms' }}>
            <span className="hm-col-label">For Students</span>
            <h3 className="hm-audience-title">Practise like it&apos;s exam day.</h3>
            <p className="hm-audience-body">
              Work at your own pace on desktop, tablet, or phone. Autosave keeps every handwritten page, calculation, and draft memo intact until you submit with your Student ID.
            </p>
            <Link className="hm-inline-cta" href={user ? '/simulations' : '/signup'}>
              {user ? 'Go to Student Dashboard' : 'Create student account'} →
            </Link>
          </div>

          <div className="hm-audience-col hm-audience-divider" data-reveal style={{ '--d': '140ms' }}>
            <span className="hm-col-label">For Lecturers</span>
            <h3 className="hm-audience-title">Author cases &amp; grade in one place.</h3>
            <p className="hm-audience-body">
              Build structured quantitative questions or upload course briefs. Review submitted Student IDs, auto-verified scores, and preserved workings without chasing paper scripts.
            </p>
            <Link className="hm-inline-cta" href="/signup?creator=1">
              Apply for a creator account →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
