'use client';
import './landing.css';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ThemeToggle } from '@/lib/theme';

/* ---------- small animation helpers ---------- */
function useReveal(dep) {
  useEffect(() => {
    const nodes = document.querySelectorAll('[data-rv]');
    if (!('IntersectionObserver' in window)) {
      nodes.forEach((n) => n.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [dep]);
}

function CountUp({ to, suffix = '', duration = 1600 }) {
  const ref = useRef(null);
  const [val, setVal] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const run = () => {
      const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / duration);
        const eased = 1 - Math.pow(1 - p, 4);
        setVal(Math.round(eased * to));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          run();
          io.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to, duration]);
  return (
    <span ref={ref}>
      {val}
      {suffix}
    </span>
  );
}

function Words({ text, start = 0, step = 55, className = '' }) {
  return (
    <>
      {text.split(' ').map((w, i) => (
        <span className="v2-word" key={i}>
          <span className={`v2-word-in ${className}`} style={{ '--i': start + i * step + 'ms' }}>
            {w}&nbsp;
          </span>
        </span>
      ))}
    </>
  );
}

export default function Home() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [settings, setSettings] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const heroCard = useRef(null);
  const vidWrap = useRef(null);

  useEffect(() => {
    api('/platform/subjects').then((d) => setSubjects(d.subjects)).catch(() => {});
    api('/platform/settings').then((d) => setSettings(d.settings)).catch(() => {});
  }, []);

  useReveal(subjects.length);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 24);
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        setProgress((y / max) * 100);
        if (vidWrap.current) {
          const r = vidWrap.current.getBoundingClientRect();
          const vh = window.innerHeight;
          const p = Math.min(1, Math.max(0, 1 - r.top / vh));
          vidWrap.current.style.setProperty('--p', p.toFixed(3));
        }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // 3D tilt on hero sheet
  const onTilt = (e) => {
    const el = heroCard.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--rx', `${(-y * 8).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${(x * 10).toFixed(2)}deg`);
  };
  const resetTilt = () => {
    const el = heroCard.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };

  // cursor spotlight on cards
  const spot = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  // magnetic buttons
  const magnet = (e) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2);
    el.style.transform = `translate(${x * 0.18}px, ${y * 0.28}px)`;
  };
  const unmagnet = (e) => {
    e.currentTarget.style.transform = '';
  };

  const totalSims = subjects.reduce((s, x) => s + (x._count?.simulations || 0), 0);
  const marquee = (subjects.length ? subjects.map((s) => s.name) : ['Marketing', 'Finance', 'Accounting', 'Management', 'Economics'])
    .concat(['Case Studies', 'Graded Tests', 'Decision Games', 'Audit Labs']);

  const cta = user ? '/simulations' : '/signup';

  return (
    <div className="v2">
      <div className="v2-progress" style={{ transform: `scaleX(${progress / 100})` }} />

      {/* NAV */}
      <header className={`v2-nav ${scrolled ? 'is-scrolled' : ''}`}>
        <Link href="/" className="v2-brand" aria-label="Baobab Simulations">
          <img src="/baobab-logo.png" alt="Baobab Simulations — Intellectually Curious!" className="v2-brand-logo" />
        </Link>
        <nav className="v2-links">
          <a href="#how">How it works</a>
          <a href="#features">Features</a>
          <a href="#catalog">Subjects</a>
          <a href="#audience">For lecturers</a>
        </nav>
        <div className="v2-nav-cta">
          <ThemeToggle />
          {user ? (
            <Link href="/simulations" className="v2-btn v2-btn-dark">Open dashboard</Link>
          ) : (
            <>
              <Link href="/login" className="v2-link-quiet">Log in</Link>
              <Link href="/signup" className="v2-btn v2-btn-dark">Get started</Link>
            </>
          )}
        </div>
      </header>

      {/* HERO */}
      <section className="v2-hero">
        <video className="v2-hero-video" autoPlay loop muted playsInline preload="auto" aria-hidden="true">
          <source src="/simulation-vid1.mp4" type="video/mp4" />
        </video>
        <div className="v2-hero-veil" aria-hidden="true" />
        <div className="v2-mesh" aria-hidden="true">
          <i className="b1" /><i className="b2" /><i className="b3" />
          <span className="v2-grid" />
        </div>
        <div className="v2-particles" aria-hidden="true">
          <span /><span /><span /><span /><span /><span />
        </div>

        <div className="v2-hero-inner">
          <div className="v2-hero-copy">
            <div className="v2-eyebrow v2-fade" style={{ '--d': '0ms' }}>
              <span className="v2-live" />
              {settings?.mode === 'PAID'
                ? `GH₵${settings.priceGhs} per ${settings.billingDays} days`
                : 'Open academic access'}
              <em>New: Timed Graded Tests</em>
            </div>

            <h1 className="v2-h1">
              <Words text="Practise business cases" start={120} />
              <br />
              <Words text="the way exams are" start={380} />{' '}
              <Words text="actually marked." start={600} className="v2-grad" />
            </h1>

            <p className="v2-sub v2-fade" style={{ '--d': '900ms' }}>
              Study real financial tables, show your full working on a digital examination sheet, and get
              instantly graded. Built for Marketing, Finance, Accounting and Management students.
            </p>

            <div className="v2-cta-row v2-fade" style={{ '--d': '1050ms' }}>
              <Link href={cta} className="v2-btn v2-btn-primary v2-btn-lg" onMouseMove={magnet} onMouseLeave={unmagnet}>
                {user ? 'Open dashboard' : 'Start practising free'}
                <span className="v2-arrow">→</span>
              </Link>
              <a href="#how" className="v2-btn v2-btn-ghost v2-btn-lg">
                <span className="v2-play">▶</span> See how it works
              </a>
            </div>

            <ul className="v2-proof v2-fade" style={{ '--d': '1200ms' }}>
              <li><b>Auto-marked</b> answers</li>
              <li><b>Timed</b> graded tests</li>
              <li><b>PDF</b> reports</li>
            </ul>
          </div>

          {/* Hero visual: interactive working sheet */}
          <div
            className="v2-hero-visual v2-fade"
            style={{ '--d': '500ms' }}
            onMouseMove={onTilt}
            onMouseLeave={resetTilt}
          >
            <div className="v2-sheet-glow" aria-hidden="true" />
            <div className="v2-sheet" ref={heroCard}>
              <div className="v2-sheet-bar">
                <span /><span /><span />
                <strong>Mathematical Working Sheet</strong>
                <em>Question 1</em>
              </div>
              <div className="v2-sheet-body">
                <div className="v2-sheet-tools">
                  <b>⌨ Type</b><b className="on">✎ Write</b><b>⌫ Eraser</b>
                </div>
                <div className="v2-paper">
                  <div className="v2-line l1">
                    <span>=</span>
                    <div className="v2-frac"><u>2000</u><u className="x">2300</u></div>
                    <span className="v2-times">×</span><span>100</span>
                  </div>
                  <svg className="v2-ink" viewBox="0 0 320 60" fill="none">
                    <path d="M8 38 C 40 10, 70 60, 104 30 S 170 14, 200 38 S 270 52, 312 24" />
                  </svg>
                  <div className="v2-line l3"><span>=</span><b className="v2-answer">86.96%</b></div>
                </div>
              </div>
              <div className="v2-sheet-foot">
                <span>Final answer</span>
                <div className="v2-input">86.96<i className="v2-caret" /></div>
              </div>
            </div>

            <div className="v2-chip c1"><span className="v2-chip-ico ok">✓</span><div><b>Correct</b><small>Verified by server</small></div></div>
            <div className="v2-chip c2"><span className="v2-chip-ico tm">⏱</span><div><b>24:59</b><small>Time remaining</small></div></div>
            <div className="v2-chip c3"><div className="v2-score"><b>8</b><small>/10</small></div><div><b>Graded Test</b><small>Instant result</small></div></div>
          </div>
        </div>

        <a href="#marquee" className="v2-scroll" aria-label="Scroll">
          <span /><i>Scroll</i>
        </a>
      </section>

      {/* MARQUEE */}
      <section id="marquee" className="v2-marquee" aria-hidden="true">
        <div className="v2-marquee-track">
          {[...marquee, ...marquee].map((m, i) => (
            <span key={i}><i>✦</i>{m}</span>
          ))}
        </div>
      </section>

      {/* STATS */}
      <section className="v2-stats">
        <div className="v2-wrap v2-stats-grid">
          {[
            [subjects.length || 4, '', 'Academic disciplines'],
            [Math.max(totalSims, 1), '+', 'Published simulations'],
            [19, '', 'Audit Lab metrics'],
            [100, '%', 'Server-verified marking']
          ].map(([n, s, l], i) => (
            <div className="v2-stat" key={l} data-rv style={{ '--d': `${i * 90}ms` }}>
              <div className="v2-stat-n"><CountUp to={n} suffix={s} /></div>
              <div className="v2-stat-l">{l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="v2-section">
        <div className="v2-wrap">
          <div className="v2-head" data-rv>
            <span className="v2-kicker">How it works</span>
            <h2>From case study to graded result in three steps</h2>
            <p>No multiple-choice guessing. You derive the formula, substitute the figures and defend the answer, exactly like exam day.</p>
          </div>

          <div className="v2-steps">
            <div className="v2-steps-line" aria-hidden="true"><i /></div>
            {[
              ['01', 'Read the case', 'Open a simulation and study the financial tables, figures and case brief before choosing a question.', '📘'],
              ['02', 'Show your working', 'Type or hand-write on a lined digital sheet. Formula, substitution and answer are all captured.', '✎'],
              ['03', 'Submit & get marked', 'Send to your lecturer or a colleague, or sit a timed Graded Test and see a score like 7/10 instantly.', '🎯']
            ].map(([n, t, d, ico], i) => (
              <div className="v2-step" key={n} data-rv style={{ '--d': `${i * 130}ms` }}>
                <div className="v2-step-top"><span className="v2-step-num">{n}</span><span className="v2-step-ico">{ico}</span></div>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BENTO FEATURES */}
      <section id="features" className="v2-section v2-dark">
        <div className="v2-wrap">
          <div className="v2-head v2-head-light" data-rv>
            <span className="v2-kicker v2-kicker-dark">Platform</span>
            <h2>Everything exam-style practice needs</h2>
            <p>One workspace for students, lecturers and admins, with the controls each of them actually needs.</p>
          </div>

          <div className="v2-bento">
            <article className="v2-bcard span2" data-rv onMouseMove={spot}>
              <span className="v2-bico">✎</span>
              <h3>Digital working sheet</h3>
              <p>A draggable, resizable sheet with typing, pen, eraser, multiple pages and one-click handwriting clean-up.</p>
              <div className="v2-mini-sheet" aria-hidden="true">
                <i style={{ width: '72%' }} /><i style={{ width: '48%' }} /><i style={{ width: '60%' }} />
              </div>
            </article>
            <article className="v2-bcard" data-rv style={{ '--d': '80ms' }} onMouseMove={spot}>
              <span className="v2-bico">⏱</span>
              <h3>Timed Graded Tests</h3>
              <p>Admin-regulated timers, anti-leave auto-submit and instant X/N scoring.</p>
              <div className="v2-ring" aria-hidden="true"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" /><circle className="arc" cx="18" cy="18" r="15" /></svg><b>30:00</b></div>
            </article>
            <article className="v2-bcard" data-rv style={{ '--d': '0ms' }} onMouseMove={spot}>
              <span className="v2-bico">✓</span>
              <h3>Server-verified marking</h3>
              <p>Rounding and tolerance rules are checked on the server, never in the browser.</p>
            </article>
            <article className="v2-bcard" data-rv style={{ '--d': '80ms' }} onMouseMove={spot}>
              <span className="v2-bico">⚖</span>
              <h3>Boardroom decision game</h3>
              <p>Multi-round budget allocation across departments, finished with an executive memo.</p>
              <div className="v2-mini-bars" aria-hidden="true">
                <i /><i /><i /><i />
              </div>
            </article>
            <article className="v2-bcard" data-rv style={{ '--d': '160ms' }} onMouseMove={spot}>
              <span className="v2-bico">⇄</span>
              <h3>Send to lecturer or peer</h3>
              <p>Pick the recipient and let them review your full working as a PDF.</p>
            </article>
            <article className="v2-bcard span2" data-rv onMouseMove={spot}>
              <span className="v2-bico">◎</span>
              <h3>Role-based dashboards</h3>
              <p>Admins regulate timers and approvals, lecturers author and grade, students practise and track every attempt.</p>
              <div className="v2-roles" aria-hidden="true"><b>Admin</b><b>Lecturer</b><b>Student</b></div>
            </article>
          </div>
        </div>
      </section>

      {/* CATALOG */}
      <section id="catalog" className="v2-section v2-tint">
        <div className="v2-wrap">
          <div className="v2-head" data-rv>
            <span className="v2-kicker">Course catalog</span>
            <h2>Available subjects</h2>
          </div>
          <div className="v2-subjects">
            {subjects.map((s, i) => (
              <Link
                key={s.id}
                href={user ? `/simulations?subject=${s.slug}` : '/login'}
                className="v2-subject"
                data-rv
                style={{ '--d': `${(i % 3) * 90}ms` }}
                onMouseMove={spot}
              >
                <span className="v2-subject-idx">{String(i + 1).padStart(2, '0')}</span>
                <h3>{s.name}</h3>
                <p>{s.description}</p>
                <div className="v2-subject-foot">
                  <span>{s._count.simulations} {s._count.simulations === 1 ? 'simulation' : 'simulations'}</span>
                  <i>→</i>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* AUDIENCE */}
      <section id="audience" className="v2-section">
        <div className="v2-wrap v2-audience">
          <div className="v2-aud" data-rv>
            <span className="v2-kicker">For students</span>
            <h3>Practise like it&apos;s exam day.</h3>
            <p>Work on desktop, tablet or phone. Autosave keeps every page and calculation safe until you submit with your Student ID.</p>
            <Link href={cta} className="v2-btn v2-btn-dark">{user ? 'Go to dashboard' : 'Create student account'} →</Link>
          </div>
          <div className="v2-aud v2-aud-alt" data-rv style={{ '--d': '120ms' }}>
            <span className="v2-kicker v2-kicker-dark">For lecturers</span>
            <h3>Author cases and grade in one place.</h3>
            <p>Build structured quantitative questions, review submitted work as clean PDFs and unlock retakes with one click.</p>
            <Link href="/signup?creator=1" className="v2-btn v2-btn-light">Apply for a lecturer account →</Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="v2-final">
        <div className="v2-wrap" data-rv>
          <h2>Ready to practise the way exams are really marked?</h2>
          <p>Join students and lecturers turning case studies into confidence.</p>
          <div className="v2-cta-row" style={{ justifyContent: 'center' }}>
            <Link href={cta} className="v2-btn v2-btn-light v2-btn-lg" onMouseMove={magnet} onMouseLeave={unmagnet}>
              {user ? 'Open dashboard' : 'Create free account'} <span className="v2-arrow">→</span>
            </Link>
            {!user && <Link href="/login" className="v2-btn v2-btn-outline v2-btn-lg">Log in</Link>}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="v2-footer">
        <div className="v2-wrap v2-foot-grid">
          <div>
            <div className="v2-brand v2-brand-light">
              <img src="/baobab-logo.png" alt="Baobab Simulations — Intellectually Curious!" className="v2-brand-logo v2-brand-logo-foot" />
            </div>
            <p>Practical Business &amp; Management Simulations. Intellectually Curious!</p>
          </div>
          <div><h4>Platform</h4><a href="#how">How it works</a><a href="#features">Features</a><a href="#catalog">Subjects</a></div>
          <div><h4>Account</h4><Link href="/login">Log in</Link><Link href="/signup">Student sign up</Link><Link href="/signup?creator=1">Lecturer sign up</Link></div>
        </div>
        <div className="v2-wrap v2-foot-base">
          <span>© {new Date().getFullYear()} Baobab Simulations</span>
          <span>Intellectually Curious! • Made for students in Ghana 🇬🇭</span>
        </div>
      </footer>
    </div>
  );
}
