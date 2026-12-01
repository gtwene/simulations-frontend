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
              <span className="hm-pill-dot" aria-hidden="true" />
              <span>
                {settings?.mode === 'PAID'
                  ? `GH₵${settings.priceGhs} per ${settings.billingDays} days`
                  : 'Open Academic Access'}
              </span>
              <span className="hm-meta-sep">·</span>
              <span>Built for Ghanaian universities</span>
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
                <Link className="hm-ghost-btn" href="/login">
                  Sign in
                </Link>
              ) : (
                <a className="hm-ghost-btn" href="#catalog">
                  Browse subjects ↓
                </a>
              )}
            </div>

            <div className="hm-trust hm-enter" style={{ '--d': '340ms' }}>
              <span>✓ Timed graded tests</span>
              <span>✓ Auto-marked answers</span>
              <span>✓ Handwritten working sheets</span>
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
      {/* How it works */}
      <section className="hm-band hm-band-tint">
        <div className="hm-wrap">
          <div className="hm-catalog-head" data-reveal style={{ '--d': '0ms' }}>
            <span className="hm-col-label">How it works</span>
            <h2 className="hm-section-title">From case study to graded result in three steps</h2>
          </div>
          <div className="hm-steps">
            {[
              ['01', 'Read the case', 'Open a simulation, study the financial tables and case brief, then pick the question you want to tackle.'],
              ['02', 'Show your working', 'Type or hand-write on a lined digital examination sheet. Your formula, substitution and answer are all captured.'],
              ['03', 'Submit & get marked', 'Send it to your lecturer or a colleague, or sit a timed Graded Test and get an instant score like 7/10.']
            ].map(([n, t, d], i) => (
              <div className="hm-step" key={n} data-reveal style={{ '--d': `${i * 100}ms` }}>
                <span className="hm-step-num">{n}</span>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature grid */}
      <section className="hm-band">
        <div className="hm-wrap">
          <div className="hm-catalog-head" data-reveal style={{ '--d': '0ms' }}>
            <span className="hm-col-label">Platform</span>
            <h2 className="hm-section-title">Everything an exam-style practice needs</h2>
          </div>
          <div className="hm-features">
            {[
              ['✎', 'Digital working sheet', 'Draggable, resizable sheet with typing, pen, eraser, multi-page and one-click cleanup.'],
              ['⏱', 'Timed Graded Tests', 'Admin-regulated timers, anti-leave auto-submit and instant X/N scoring.'],
              ['✓', 'Server-verified marking', 'Answers are checked on the server with rounding and tolerance rules.'],
              ['⚖', 'Boardroom decision game', 'Multi-round budget allocation across departments with an executive memo.'],
              ['⇄', 'Send to lecturer or peer', 'Choose who receives your submission and let them review your full working as a PDF.'],
              ['◎', 'Role-based control', 'Admins, lecturers and students each get a dashboard built for their job.']
            ].map(([ico, t, d], i) => (
              <div className="hm-feature" key={t} data-reveal style={{ '--d': `${(i % 3) * 90}ms` }}>
                <span className="hm-feature-ico" aria-hidden="true">{ico}</span>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="hm-cta-band">
        <div className="hm-wrap hm-cta-inner" data-reveal style={{ '--d': '0ms' }}>
          <h2>Ready to practise the way exams are really marked?</h2>
          <p>Join students and lecturers already using SimulationsGH to turn case studies into confidence.</p>
          <div className="hm-actions" style={{ justifyContent: 'center' }}>
            <Link className="hm-cta-btn" href={user ? '/simulations' : '/signup'}>
              {user ? 'Open dashboard' : 'Create free account'} →
            </Link>
            {!user && <Link className="hm-cta-ghost" href="/signup?creator=1">I&apos;m a lecturer</Link>}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="hm-footer">
        <div className="hm-wrap hm-footer-grid">
          <div>
            <div className="hm-footer-brand">
              <img src="/logo.svg" alt="" width={28} height={28} style={{ borderRadius: 8 }} />
              <span>SimulationsGH</span>
            </div>
            <p className="hm-footer-tag">Practical Business &amp; Management Simulations.</p>
          </div>
          <div>
            <span className="hm-footer-h">Platform</span>
            <Link href={user ? '/simulations' : '/login'}>Simulations</Link>
            <a href="#catalog">Subjects</a>
          </div>
          <div>
            <span className="hm-footer-h">Account</span>
            <Link href="/login">Sign in</Link>
            <Link href="/signup">Student sign up</Link>
            <Link href="/signup?creator=1">Lecturer sign up</Link>
          </div>
        </div>
        <div className="hm-wrap hm-footer-base">
          <span>© {new Date().getFullYear()} simulationsgh.com. All rights reserved.</span>
          <span>Made for students in Ghana</span>
        </div>
      </footer>
    </div>
  );
}
