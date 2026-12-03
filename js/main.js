/**
 * Vacation by Angela
 * Interactive functionality: Navigation, Contact Form, Carousel & Smooth UX
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Mobile Navigation Toggle
  const mobileToggle = document.getElementById('mobileToggle');
  const mainNav = document.getElementById('mainNav');

  if (mobileToggle && mainNav) {
    mobileToggle.addEventListener('click', () => {
      const isExpanded = mobileToggle.getAttribute('aria-expanded') === 'true';
      mobileToggle.setAttribute('aria-expanded', !isExpanded);
      mainNav.classList.toggle('active');
    });

    // Close mobile nav when clicking a link
    mainNav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        mainNav.classList.remove('active');
        mobileToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // 2. Header shadow on scroll
  const header = document.querySelector('.site-header');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      header.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.4)';
    } else {
      header.style.boxShadow = 'none';
    }
  });

  // 3. Contact Preference Radio Toggle
  const prefRadios = document.querySelectorAll('input[name="preferredContact"]');
  const toggleOptions = document.querySelectorAll('.toggle-option');
  const emailInput = document.getElementById('clientEmail');
  const phoneInput = document.getElementById('clientPhone');

  prefRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
      toggleOptions.forEach(opt => opt.classList.remove('active'));
      const parentLabel = e.target.closest('.toggle-option');
      if (parentLabel) parentLabel.classList.add('active');

      if (e.target.value === 'phone') {
        phoneInput.required = true;
        phoneInput.placeholder = "Your best phone number *";
        emailInput.required = false;
        emailInput.placeholder = "Your email address (optional)";
      } else {
        emailInput.required = true;
        emailInput.placeholder = "Your email address *";
        phoneInput.required = false;
        phoneInput.placeholder = "Your phone number (optional)";
      }
    });
  });

  // 4. Contact Form Submission Handling
  //    Posts to a Google Apps Script Web App (invisible to the customer).
  //    The script logs the entry to a Google Sheet and emails Angela.
  const contactForm = document.getElementById('tripInquiryForm');
  const formFeedback = document.getElementById('formFeedback');

  // 👉 PASTE YOUR GOOGLE APPS SCRIPT WEB APP URL BELOW
  const FORM_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxQTMEGV5h7C1yIG8-ydBdg8Dc1_e3B1PtXcC5Hq3d2GBjAS7X5cuxjNIFlqbeQrUs/exec';

  function showFeedback(ok, name) {
    if (!formFeedback) return;
    formFeedback.className = 'form-feedback ' + (ok ? 'success' : 'error');
    formFeedback.style.display = 'block';
    if (ok) {
      formFeedback.innerHTML = `
        <strong>Thank you, ${name}!</strong><br>
        Your vacation request has been received. Angela will be in touch within 24 hours
        to start dreaming up your perfect getaway.
      `;
    } else {
      formFeedback.innerHTML = `
        <strong>Something went wrong.</strong><br>
        Please try again in a moment, or call/text Angela directly at
        <a href="tel:+12086294229" style="font-weight:700;">+1-208-629-4229</a>.
      `;
    }
    formFeedback.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // Humans take a while to fill out the form; bots submit almost instantly.
  const MIN_FILL_MS = 4000;
  const formLoadedAt = Date.now();

  if (contactForm) {
    const tsField = document.getElementById('form_sent_timestamp');
    if (tsField) tsField.value = String(formLoadedAt);

    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const name = document.getElementById('clientName').value.trim();
      const preferred = document.querySelector('input[name="preferredContact"]:checked')?.value || 'email';
      const email = document.getElementById('clientEmail').value.trim();
      const phone = document.getElementById('clientPhone').value.trim();
      const destination = document.getElementById('destination').value.trim();
      const timeframe = document.getElementById('timeframe').value.trim();
      const tripStyle = document.getElementById('tripStyle').value;
      const notes = document.getElementById('tripNotes').value.trim();

      // Honeypot: if a bot filled the hidden field, pretend success and drop it.
      const honeypot = document.getElementById('company_website')?.value || '';
      const elapsedMs = Date.now() - formLoadedAt;

      // Turnstile puts its token in a hidden input inside the form.
      const turnstileToken = contactForm.querySelector('[name="cf-turnstile-response"]')?.value || '';

      // Simple validation
      if (!name) { alert('Please enter your name.'); return; }
      if (preferred === 'email' && !email) { alert('Please provide your email address.'); return; }
      if (preferred === 'phone' && !phone) { alert('Please provide your phone number.'); return; }
      if (!turnstileToken) {
        alert('Please wait a moment for the security check to finish, then try again.');
        return;
      }

      const submitBtn = contactForm.querySelector('.form-submit-btn');
      const submitLabel = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sending…'; }

      try {
        if (honeypot || elapsedMs < MIN_FILL_MS) {
          // Bot detected — do NOT send, just show a fake success.
          contactForm.reset();
          showFeedback(true, name);
          return;
        }

        // Honeypot and timing are also sent so the Apps Script can re-check
        // them (bots that post straight to the endpoint skip this page's JS).
        const payload = {
          name, preferred, email, phone,
          destination, timeframe, tripStyle, notes,
          turnstileToken,
          company_website: honeypot,
          elapsedMs
        };

        // Use text/plain to trigger a "simple" CORS request (no preflight),
        // which Google Apps Script can handle without custom header setup.
        const res = await fetch(FORM_ENDPOINT, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        });

        contactForm.reset();
        showFeedback(true, name);
      } catch (err) {
        console.error('Form submission error:', err);
        showFeedback(false, name);
      } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = submitLabel; }
        // Turnstile tokens are single-use; get a fresh one for any next submit.
        if (window.turnstile) window.turnstile.reset();
      }
    });
  }

  // 5. Testimonials Carousel
  const track = document.getElementById('reviewsTrack');
  const prevBtn = document.getElementById('carouselPrev');
  const nextBtn = document.getElementById('carouselNext');
  const dotsContainer = document.getElementById('carouselDots');
  const carousel = document.getElementById('reviewsCarousel');

  if (track && prevBtn && nextBtn && dotsContainer) {
    const slides = Array.from(track.querySelectorAll('.carousel-slide'));
    const totalSlides = slides.length;
    let currentIndex = 0;
    let autoPlayTimer = null;

    function getVisibleCount() {
      if (window.innerWidth >= 1024) return 3;
      if (window.innerWidth >= 640) return 2;
      return 1;
    }

    function getMaxIndex() {
      return Math.max(0, totalSlides - getVisibleCount());
    }

    function updateDots() {
      dotsContainer.innerHTML = '';
      const maxIdx = getMaxIndex();
      for (let i = 0; i <= maxIdx; i++) {
        const dot = document.createElement('button');
        dot.className = `carousel-dot ${i === currentIndex ? 'active' : ''}`;
        dot.setAttribute('aria-label', `Go to review slide ${i + 1}`);
        dot.addEventListener('click', () => {
          goToSlide(i);
          resetAutoPlay();
        });
        dotsContainer.appendChild(dot);
      }
    }

    function updateCarousel() {
      const visibleCount = getVisibleCount();
      const maxIdx = getMaxIndex();
      if (currentIndex > maxIdx) {
        currentIndex = maxIdx;
      }

      const slideWidthPercent = 100 / visibleCount;
      track.style.transform = `translateX(-${currentIndex * slideWidthPercent}%)`;

      // Update active dot
      const dots = dotsContainer.querySelectorAll('.carousel-dot');
      dots.forEach((dot, idx) => {
        dot.classList.toggle('active', idx === currentIndex);
      });
    }

    function goToSlide(index) {
      const maxIdx = getMaxIndex();
      if (index < 0) {
        currentIndex = maxIdx;
      } else if (index > maxIdx) {
        currentIndex = 0;
      } else {
        currentIndex = index;
      }
      updateCarousel();
    }

    prevBtn.addEventListener('click', () => {
      goToSlide(currentIndex - 1);
      resetAutoPlay();
    });

    nextBtn.addEventListener('click', () => {
      goToSlide(currentIndex + 1);
      resetAutoPlay();
    });

    // Touch Swipe support
    let startX = 0;
    let isTouching = false;

    track.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX;
      isTouching = true;
      stopAutoPlay();
    }, { passive: true });

    track.addEventListener('touchend', (e) => {
      if (!isTouching) return;
      const endX = e.changedTouches[0].clientX;
      const diff = startX - endX;
      if (Math.abs(diff) > 45) {
        if (diff > 0) {
          goToSlide(currentIndex + 1);
        } else {
          goToSlide(currentIndex - 1);
        }
      }
      isTouching = false;
      startAutoPlay();
    }, { passive: true });

    // Auto Play (pauses on hover)
    function startAutoPlay() {
      stopAutoPlay();
      autoPlayTimer = setInterval(() => {
        goToSlide(currentIndex + 1);
      }, 5500);
    }

    function stopAutoPlay() {
      if (autoPlayTimer) clearInterval(autoPlayTimer);
    }

    function resetAutoPlay() {
      stopAutoPlay();
      startAutoPlay();
    }

    if (carousel) {
      carousel.addEventListener('mouseenter', stopAutoPlay);
      carousel.addEventListener('mouseleave', startAutoPlay);
    }

    // Responsive window resize
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        updateDots();
        updateCarousel();
      }, 100);
    });

    // Initialize carousel
    updateDots();
    updateCarousel();
    startAutoPlay();
  }

  // 6. Partner Portals Carousels (Interactive tabs, arrows, dots & swipe for multi-option cards)
  const partnerCarousels = document.querySelectorAll('[data-partner-carousel]');

  partnerCarousels.forEach((carouselEl) => {
    const track = carouselEl.querySelector('.partner-carousel-track');
    const slides = Array.from(carouselEl.querySelectorAll('.partner-carousel-slide'));
    const prevBtn = carouselEl.querySelector('.partner-nav-btn.prev');
    const nextBtn = carouselEl.querySelector('.partner-nav-btn.next');
    const dotsContainer = carouselEl.querySelector('.partner-dots');
    const tabs = Array.from(carouselEl.querySelectorAll('.partner-tab'));

    if (!track || slides.length <= 1) return;

    let currentIndex = 0;
    const totalSlides = slides.length;

    function buildDots() {
      if (!dotsContainer) return;
      dotsContainer.innerHTML = '';
      slides.forEach((_, idx) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = `partner-dot ${idx === 0 ? 'active' : ''}`;
        dot.setAttribute('aria-label', `Go to option ${idx + 1}`);
        dot.addEventListener('click', () => goToPartnerSlide(idx));
        dotsContainer.appendChild(dot);
      });
    }

    function updateCarousel() {
      track.style.transform = `translateX(-${currentIndex * 100}%)`;

      if (dotsContainer) {
        const dots = dotsContainer.querySelectorAll('.partner-dot');
        dots.forEach((dot, idx) => {
          dot.classList.toggle('active', idx === currentIndex);
        });
      }

      tabs.forEach((tab, idx) => {
        const isActive = idx === currentIndex;
        tab.classList.toggle('active', isActive);
        tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
    }

    function goToPartnerSlide(index) {
      if (index < 0) {
        currentIndex = totalSlides - 1;
      } else if (index >= totalSlides) {
        currentIndex = 0;
      } else {
        currentIndex = index;
      }
      updateCarousel();
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', (e) => {
        e.preventDefault();
        goToPartnerSlide(currentIndex - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', (e) => {
        e.preventDefault();
        goToPartnerSlide(currentIndex + 1);
      });
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', (e) => {
        e.preventDefault();
        goToPartnerSlide(idx);
      });
    });

    // Touch swipe support
    let startX = 0;
    let isTouching = false;

    track.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX;
      isTouching = true;
    }, { passive: true });

    track.addEventListener('touchend', (e) => {
      if (!isTouching) return;
      const endX = e.changedTouches[0].clientX;
      const diff = startX - endX;
      if (Math.abs(diff) > 35) {
        if (diff > 0) {
          goToPartnerSlide(currentIndex + 1);
        } else {
          goToPartnerSlide(currentIndex - 1);
        }
      }
      isTouching = false;
    }, { passive: true });

    buildDots();
    updateCarousel();
  });
});

