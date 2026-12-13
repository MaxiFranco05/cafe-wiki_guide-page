/*
 * C-22 mockup: "Pasos siguientes" without a scrollbar.
 * - Only whole rows that fit are shown (fixed 44 px rows; the rest are clipped, never scrolled).
 * - When the active step changes, the list slides up (or down when going back) by the number of
 *   steps skipped; leaving rows fade out, arriving rows fade in. transform + opacity only.
 * - prefers-reduced-motion: no movement, a short cross-fade.
 * Every transition returns its Animation objects so a page can freeze them at any time (filmstrips).
 */
window.UpcomingMotion = (() => {
  const ROW = 44;
  const DURATION = 360;
  const EASE = 'cubic-bezier(0.77, 0, 0.175, 1)'; // --ease-in-out: the rise reads as one calm movement
  const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'; // --ease-out
  const FADE = 140;
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const CHECK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><polyline points="8 12.5 11 15.5 16 9.5" /></svg>';

  class List {
    /** section: .brew-timer-upcoming containing .upcoming-viewport > ol. */
    constructor(section, phases, { reduced = false, fixedRows = null } = {}) {
      this.section = section;
      this.viewport = section.querySelector('.upcoming-viewport');
      this.ol = section.querySelector('ol');
      this.phases = phases;
      this.reduced = reduced;
      this.fixedRows = fixedRows;
      this.index = 0;
      this.last = document.createElement('p');
      this.last.className = 'brew-timer-last';
      this.last.innerHTML = `${CHECK}Último paso`;
      this.viewport.after(this.last);
      this.running = [];
      if (fixedRows == null && 'ResizeObserver' in window) {
        new ResizeObserver(() => this.fit()).observe(section);
      }
      this.fit();
    }

    /** Whole rows only: the viewport height is a multiple of the row height. */
    fit() {
      let rows = this.fixedRows;
      if (rows == null) {
        const head = this.section.querySelector('h3')?.offsetHeight ?? 0;
        const free = this.section.clientHeight - head - 8;
        rows = Math.max(1, Math.floor(free / ROW));
      }
      this.viewport.style.height = `${rows * ROW + 1}px`; // +1: top divider
    }

    rows(index) {
      return this.phases.slice(index + 1)
        .map((p) => `<li><span>${mmss(p.start)}</span><b>${p.title}</b><em>→ ${p.cum} g</em></li>`).join('');
    }

    set(index) {
      this.cancel();
      this.index = index;
      this.ol.innerHTML = this.rows(index);
      this.ol.style.transform = '';
      const isLast = index >= this.phases.length - 1;
      this.viewport.hidden = isLast;
      this.last.hidden = !isLast;
    }

    cancel() {
      this.running.forEach((a) => a.cancel());
      this.running = [];
      this.section.querySelectorAll('.upcoming-ghost').forEach((g) => g.remove());
    }

    /** Animate to another active step. Returns the animations (already playing). */
    go(target) {
      const from = this.index;
      if (target === from) return [];
      const lastNow = from >= this.phases.length - 1;
      const lastNext = target >= this.phases.length - 1;
      const anims = [];
      const opts = { duration: DURATION, easing: EASE, fill: 'both' };

      if (this.reduced) {
        // Cross-fade: a copy of the old list fades out over the new one.
        const ghost = (lastNow ? this.last : this.viewport).cloneNode(true);
        ghost.classList.add('upcoming-ghost');
        ghost.removeAttribute('hidden');
        this.section.style.position = 'relative';
        const box = (lastNow ? this.last : this.viewport);
        ghost.style.cssText += `;position:absolute;left:${box.offsetLeft}px;top:${box.offsetTop}px;width:${box.offsetWidth}px;margin:0;`;
        this.set(target);
        this.section.append(ghost);
        anims.push(ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE, easing: 'linear', fill: 'both' }));
        anims.push((lastNext ? this.last : this.viewport).animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE, easing: 'linear', fill: 'both' }));
        anims[0].onfinish = () => ghost.remove();
        this.running = anims;
        return anims;
      }

      if (target > from) {
        const k = target - from;
        // Rows stay rendered from the old step; the whole list rises k rows.
        anims.push(this.ol.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-k * ROW}px)` }], opts));
        [...this.ol.children].slice(0, k).forEach((li) => {
          anims.push(li.animate([{ opacity: 1 }, { opacity: 0 }], { ...opts, duration: DURATION * 0.6 }));
        });
        if (lastNext) {
          this.section.style.position = 'relative';
          this.last.hidden = false;
          this.last.style.position = 'absolute';
          this.last.style.left = `${this.viewport.offsetLeft}px`;
          this.last.style.right = `${this.section.clientWidth - this.viewport.offsetLeft - this.viewport.offsetWidth}px`;
          this.last.style.top = `${this.viewport.offsetTop}px`;
          anims.push(this.last.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { ...opts, delay: DURATION * 0.4 }));
        }
        anims[0].onfinish = () => { this.last.style.position = ''; this.set(target); };
      } else {
        const k = from - target;
        if (lastNow) {
          this.section.style.position = 'relative';
          const ghost = this.last.cloneNode(true);
          ghost.classList.add('upcoming-ghost');
          ghost.style.cssText += `;position:absolute;left:${this.last.offsetLeft}px;top:${this.last.offsetTop}px;width:${this.last.offsetWidth}px;margin:0;`;
          this.section.append(ghost);
          anims.push(ghost.animate([{ opacity: 1 }, { opacity: 0 }], { ...opts, duration: DURATION * 0.5 }));
        }
        this.set(target);
        // New rows are prepended; the list starts k rows up and comes down.
        anims.push(this.ol.animate([{ transform: `translateY(${-k * ROW}px)` }, { transform: 'translateY(0)' }], opts));
        [...this.ol.children].slice(0, k).forEach((li) => {
          anims.push(li.animate([{ opacity: 0 }, { opacity: 1 }], { ...opts, delay: DURATION * 0.3, duration: DURATION * 0.7 }));
        });
        anims[anims.length - 1].onfinish = () => this.section.querySelectorAll('.upcoming-ghost').forEach((g) => g.remove());
      }
      this.running = anims;
      return anims;
    }
  }

  /** Card flash already used by the app on phase change (SU-02), as an opacity-only overlay. */
  function flashCard(card) {
    let overlay = card.querySelector('.card-flash');
    if (!overlay) {
      overlay = document.createElement('i');
      overlay.className = 'card-flash';
      overlay.setAttribute('aria-hidden', 'true');
      card.prepend(overlay);
    }
    return overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: EASE_OUT, fill: 'both' });
  }

  return { List, flashCard, ROW, DURATION };
})();
