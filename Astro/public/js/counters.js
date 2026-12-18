/* Helareo count-up numbers (GSAP + ScrollTrigger, loaded from /js/vendor/ by the layout).
   Opt-in through a custom attribute on a span inside the stat text:
      data-counter-number="whole"   counts in steps of 1   (e.g. 25 in "25k+", 120 in "120+")
      data-counter-number="decimal" counts in steps of 0.1 (e.g. 4.9)
   The "k+" / "+" next to the span is plain text and stays still. To change a number,
   edit the span text. Counts up from 0 in 2s (power2.out) when the number reaches 88%
   of the screen height, once. Remove the attribute to switch it off for one number,
   or remove this script from src/layouts/BaseLayout.astro (the layout does not depend on it).
   Visitors who prefer reduced motion see the typed value. */
(function () {
  window.Webflow = window.Webflow || [];
  window.Webflow.push(function () {
    if (!window.gsap || !window.ScrollTrigger) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);
    gsap.utils.toArray('[data-counter-number="whole"]').forEach(function (el) {
      gsap.from(el, { textContent: 0, snap: { textContent: 1 }, duration: 2, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });
    gsap.utils.toArray('[data-counter-number="decimal"]').forEach(function (el) {
      gsap.from(el, { textContent: 0, snap: { textContent: 0.1 }, duration: 2, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });
  });
})();
