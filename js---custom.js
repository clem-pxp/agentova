/* ================================================================== */
/* CONSTANTS                                                          */
/* ================================================================== */

/* ---------- GSAP REGISTER ---------- */
const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
const SplitText = window.SplitText;
const CustomEase = window.CustomEase;
gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);

/* ---------- CUSTOM EASINGS ---------- */
CustomEase.create('smooth-ease', '0.625, 0.05, 0, 1');
CustomEase.create('elastic-ease', '0.34, 1.35, 0.64, 1');

/* ---------- EASINGS & DURATIONS ---------- */
const easings = {
  smooth: 'smooth-ease',
  elastic: 'elastic-ease',
};

const durations = {
  xs: 0.3,
  s: 0.45,
  m: 0.6,
  l: 0.8,
  xl: 1,
  stagger: 0.05,
};

/* ---------- GSAP DEFAULTS ---------- */
gsap.defaults({
  ease: easings.smooth,
  duration: durations.m,
});

/* ---------- BREAKPOINTS ---------- */
const breakpoints = {
  isDesktop: '(min-width: 992px)',
  isMobile: '(max-width: 767px)',
  reduceMotion: '(prefers-reduced-motion: reduce)',
};

/* ---------- GLOBAL VARIABLES ---------- */
let lenis;
let menuButton;

/* ---------- SCROLL RESTORATION ---------- */
history.scrollRestoration = 'manual';

/* ================================================================== */
/* UTILITIES                                                          */
/* ================================================================== */

/* ---------- HELPER FUNCTIONS ---------- */
const $ = (selector, context = document) => context.querySelector(selector);
const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));
const has = (selector, context = document) => !!$(selector, context);

/* ---------- DEBOUNCE ON WIDTH CHANGE ---------- */
function debounceOnWidthChange(callback, delay) {
  let timeout;
  let lastWidth = innerWidth;
  return function (...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      const currentWidth = innerWidth;
      if (currentWidth !== lastWidth) {
        lastWidth = currentWidth;
        callback.apply(this, args);
      }
    }, delay);
  };
}
/* ---------- DYNAMIC SCRIPT ---------- */
function loadScript(url) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${url}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = url;
    script.onload = resolve;
    script.onerror = reject;
    document.body.appendChild(script);
  });
}

/* ================================================================== */
/* GLOBAL FUNCTIONS                                                   */
/* ================================================================== */

/* ---------- DISPOSABLES SYSTEM ---------- */
function initDisposables() {
  if (window.__disposablesInit) return;
  window.__disposablesInit = true;

  const disposables = [];

  window.addDisposable = (fn) => {
    if (typeof fn === 'function') {
      disposables.push(fn);
    }
    return fn;
  };
}

/* ---------- OBSERVER HUB ---------- */
function initObserverHub() {
  if (window.__observerHubInit) return;
  window.__observerHubInit = true;

  const observers = new Map();

  function getObserverKey(options = {}) {
    const threshold = Array.isArray(options.threshold) ? options.threshold.join(',') : options.threshold ?? 0;
    const rootMargin = options.rootMargin ?? '0px 0px 0px 0px';
    return JSON.stringify({ t: threshold, r: rootMargin });
  }

  window.getObserver = (options = {}) => {
    const key = getObserverKey(options);
    if (observers.has(key)) {
      return observers.get(key);
    }

    const observer = new IntersectionObserver((entries) => {
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const callbacks = entry.target.__ioCallbacks;
        if (callbacks) {
          for (let j = 0; j < callbacks.length; j++) {
            callbacks[j](entry);
          }
        }
      }
    }, options);

    observers.set(key, observer);
    return observer;
  };

  window.observeWith = (element, options = {}, callback) => {
    if (!element || typeof callback !== 'function') {
      return () => {};
    }

    const observer = window.getObserver(options);
    element.__ioCallbacks = element.__ioCallbacks || [];
    element.__ioCallbacks.push(callback);
    observer.observe(element);

    const dispose = () => {
      if (element.__ioCallbacks) {
        element.__ioCallbacks = element.__ioCallbacks.filter((cb) => cb !== callback);
      }
      try {
        observer.unobserve(element);
      } catch (e) {}
    };

    return window.addDisposable ? window.addDisposable(dispose) : dispose;
  };
}

/* ---------- PAGE VISIBILITY ---------- */
function initPageVisibility() {
  if (window.__pageVisibilityInit) return;
  window.__pageVisibilityInit = true;

  let shouldRestartLenis = false;

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (window.lenis && !window.lenis.__paused && window.lenis.stop) {
        window.lenis.stop();
        shouldRestartLenis = true;
      } else {
        shouldRestartLenis = false;
      }
      gsap.ticker.sleep();
    } else {
      requestAnimationFrame(() => {
        if (window.lenis && window.lenis.resize) {
          window.lenis.resize();
        }
        ScrollTrigger.refresh();
        gsap.ticker.wake();
        if (shouldRestartLenis && window.lenis && !window.lenis.__paused && window.lenis.start) {
          window.lenis.start();
        }
      });
    }
  });
}

/* ================================================================== */
/* COMMON FUNCTIONS (Init on every page)                             */
/* ================================================================== */

/* ---------- LENIS INIT ---------- */
function initLenis() {
  if (lenis) return;

  const Lenis = window.Lenis;
  lenis = new Lenis({
    lerp: 0.165,
    wheelMultiplier: 1.25,
  });

  lenis.on('scroll', ScrollTrigger.update);

  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });

  gsap.ticker.lagSmoothing(500, 33);

  window.lenis = lenis;
}

/* ---------- LENIS SCROLL DIRECTION ---------- */
function initLenisCheckScrollUpDown() {
  if (!lenis) return;

  let lastScroll = 0;

  function handleScroll(event) {
    const currentScroll = event.targetScroll;

    if (Math.abs(lastScroll - currentScroll) >= 50) {
      document.body.setAttribute('data-scrolling-direction', currentScroll > lastScroll ? 'down' : 'up');
      lastScroll = currentScroll;
    }

    document.body.setAttribute('data-scrolling-started', currentScroll > 50 ? 'true' : 'false');
  }

  lenis.on('scroll', handleScroll);
}

/* ---------- MOBILE MENU ---------- */
function initMobileMenu() {
  menuButton = document.querySelector('.menu-button');
  if (!menuButton) return;

  const menu = document.querySelector('.nav_menu_outer');
  const menuBg = document.querySelector('.menu_bg');
  if (!menu) return;

  // Initialize activeTimeouts array if not exists
  if (!window.activeTimeouts) {
    window.activeTimeouts = [];
  }

  let isOpen = false;
  let isClosing = false;

  const openMenu = () => {
    if (isClosing) return;
    isOpen = true;
    if (lenis) lenis.stop();
    menuButton.classList.add('close');
    document.body.setAttribute('data-nav-status', 'open');
    menu.setAttribute('data-state', 'open');
  };

  const closeMenu = () => {
    if (!isOpen || isClosing) return;
    isClosing = true;
    menu.classList.add('is-closing');
    document.body.setAttribute('data-nav-status', 'closed');
    menuButton.classList.remove('close');
    if (lenis) lenis.start();

    const timeout = setTimeout(() => {
      isOpen = false;
      isClosing = false;
      menu.setAttribute('data-state', 'closed');
      menu.classList.remove('is-closing');
    }, 450);

    window.activeTimeouts.push(timeout);
  };

  menuButton.addEventListener('click', () => {
    isOpen ? closeMenu() : openMenu();
  });

  if (menuBg) {
    menuBg.addEventListener('click', closeMenu);
  }

  menu.addEventListener('click', (e) => {
    if (e.target.matches('a')) closeMenu();
  });
}

/* ---------- CURRENT YEAR ---------- */
function initCurrentYear(container = document) {
  const yearElements = $$('[data-current-year]', container);
  if (yearElements.length === 0) return;
  const currentYear = new Date().getFullYear();
  yearElements.forEach((element) => {
    element.textContent = currentYear;
  });
}

/* ================================================================== */
/* PAGE-SPECIFIC FUNCTIONS (Conditional init)                        */
/* ================================================================== */

/* ---------- TEXT SPLIT ---------- */
function initSplit(container = document) {
  const elementsToSplit = container.querySelectorAll('[data-split]');
  if (elementsToSplit.length === 0) return;

  elementsToSplit.forEach((element) => {
    if (element.classList.contains('split-done')) return;

    const splitType = element.dataset.split;
    const useMask = element.dataset.splitMask !== 'false';
    const addIndex = element.dataset.splitIndex === 'true';

    const config = {
      type: splitType,
      linesClass: 'single-line',
      wordsClass: 'word',
      charsClass: 'char',
    };

    if (useMask) {
      config.mask = splitType;
    }

    config.onSplit = (instance) => {
      if (addIndex) {
        const items = instance[splitType] || [];
        items.forEach((item, i) => {
          item.style.setProperty('--index', i);
        });
      }

      if (element.hasAttribute('data-reveal') && element.dataset.reveal === 'scroll') {
        gsap.from(instance.lines, {
          yPercent: 110,
          duration: durations.l,
          stagger: durations.stagger,
          ease: easings.smooth,
          scrollTrigger: {
            trigger: element,
            start: 'clamp(top 90%)',
            once: true,
          },
        });
      }
    };

    const split = SplitText.create(element, config);

    window.addDisposable(() => {
      split.revert();
    });

    element.classList.add('split-done');
  });
}

/* ---------- FAQ ---------- */
function initFaq(container = document) {
  const items = container.querySelectorAll('[data-dropdown="item"]');
  if (items.length === 0) return;

  items.forEach((item) => {
    const trigger = item.querySelector('[data-dropdown="trigger"]');
    if (!trigger) return;

    trigger.addEventListener('click', () => {
      const isOpen = item.getAttribute('data-state') === 'open';

      items.forEach((otherItem) => {
        if (otherItem !== item) {
          otherItem.setAttribute('data-state', 'closed');
        }
      });

      item.setAttribute('data-state', isOpen ? 'closed' : 'open');

      setTimeout(() => {
        if (lenis) lenis.resize();
        ScrollTrigger.refresh();
      }, durations.m * 1000);
    });
  });
}

/* ---------- MODAL SYSTEM ---------- */
function initModal() {
  if (!window.__allModals) {
    window.__allModals = {
      wraps: new Set(),

      closeAll: function (restoreFocus = true) {
        this.wraps.forEach((wrap) => {
          if (wrap._modals && wrap._modals.closeAll) {
            wrap._modals.closeAll(restoreFocus);
          }
        });
      },

      findWrapForModal: function (name) {
        for (const wrap of this.wraps) {
          if (wrap.querySelector(`[data-modal-target="${name}"]`)) {
            return wrap;
          }
        }
        return null;
      },
    };

    window.closeAllModals = () => window.__allModals.closeAll();

    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-modal-trigger]');
      if (!trigger) return;

      const modalName = trigger.getAttribute('data-modal-trigger');

      // Security: do nothing if no value or modal doesn't exist
      if (!modalName || !modalName.trim()) return;

      const targetWrap = window.__allModals.findWrapForModal(modalName);
      if (!targetWrap || !targetWrap._modals) return;

      e.preventDefault();
      targetWrap._modals.open(modalName, trigger);
    });
  }

  const wraps = document.querySelectorAll('[data-modal="group"]');

  wraps.forEach((wrap) => {
    // Skip if already initialized
    if (wrap._modals) return;

    window.__allModals.wraps.add(wrap);

    wrap._modals = {
      open: function (name, trigger) {
        const modal = wrap.querySelector(`[data-modal-target="${name}"]`);
        if (!modal) return;

        const scroller = modal.querySelector('[data-modal-scroller]') || modal;

        this.closeAll(false);

        modal._trigger = trigger;

        if (window.lenis) {
          window.lenis.stop();
        }

        modal.setAttribute('data-modal-state', 'open');

        this.setupFocusTrap(modal);
        this.setupEscapeKey(name);

        const customInit = window[`initModal${name.charAt(0).toUpperCase() + name.slice(1)}`];
        if (typeof customInit === 'function') {
          customInit({ wrap, modal });
        }
      },

      close: (name, restoreFocus = true) => {
        const modal = wrap.querySelector(`[data-modal-target="${name}"]`);
        if (!modal) return;

        modal.setAttribute('data-modal-state', 'closed');

        if (window.lenis) {
          window.lenis.start();
        }

        const triggers = ScrollTrigger.getAll();
        triggers.forEach((trigger) => {
          const triggerScroller = trigger.vars.scroller;
          if (triggerScroller && modal.contains(triggerScroller)) {
            trigger.kill();
          }
        });

        if (modal._escapeHandler) {
          document.removeEventListener('keydown', modal._escapeHandler);
          modal._escapeHandler = null;
        }

        if (modal._focusTrapHandler) {
          modal.removeEventListener('keydown', modal._focusTrapHandler);
          modal._focusTrapHandler = null;
        }

        if (restoreFocus && modal._trigger) {
          modal._trigger.focus();
          modal._trigger = null;
        }

        gsap.delayedCall(0.75, () => {
          modal.scrollTop = 0;
          const scroller = modal.querySelector('[data-modal-scroller]');
          if (scroller) scroller.scrollTop = 0;
        });
      },

      closeAll: function (restoreFocus = true) {
        const modals = wrap.querySelectorAll('[data-modal-target]');
        modals.forEach((modal) => {
          const name = modal.getAttribute('data-modal-target');
          if (modal.getAttribute('data-modal-state') === 'open') {
            this.close(name, restoreFocus);
          }
        });
      },

      setupFocusTrap: (modal) => {
        const focusableElements = modal.querySelectorAll('a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])');

        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        modal._focusTrapHandler = (e) => {
          if (e.key !== 'Tab') return;

          if (e.shiftKey) {
            if (document.activeElement === firstElement) {
              e.preventDefault();
              lastElement.focus();
            }
          } else {
            if (document.activeElement === lastElement) {
              e.preventDefault();
              firstElement.focus();
            }
          }
        };

        modal.addEventListener('keydown', modal._focusTrapHandler);

        requestAnimationFrame(() => {
          firstElement.focus();
        });
      },

      setupEscapeKey: function (name) {
        const modal = wrap.querySelector(`[data-modal-target="${name}"]`);
        if (!modal) return;

        modal._escapeHandler = (e) => {
          if (e.key === 'Escape') {
            this.close(name);
          }
        };

        document.addEventListener('keydown', modal._escapeHandler);
      },
    };

    wrap.addEventListener('click', (e) => {
      const closeBtn = e.target.closest('[data-modal="close"]');
      if (!closeBtn) return;

      const parentModal = closeBtn.closest('[data-modal-target]');

      if (parentModal && wrap._modals) {
        const modalName = parentModal.getAttribute('data-modal-target');
        e.preventDefault();
        wrap._modals.close(modalName);
      } else if (!parentModal && wrap._modals) {
        e.preventDefault();
        wrap._modals.closeAll();
      }
    });
  });
}

/* ---------- FORM VALIDATION ---------- */
function initFormValidation(container = document) {
  const formGroups = container.querySelectorAll('[data-form="group"]');

  formGroups.forEach((formGroupWrapper) => {
    const startTime = new Date().getTime();

    const formGroup = formGroupWrapper.querySelector('form');
    if (!formGroup) return;

    formGroup.setAttribute('novalidate', 'novalidate');

    const validateFields = formGroup.querySelectorAll('[data-form="validate"]');
    const dataSubmit = formGroup.querySelector('[data-form="submit"]');
    if (!dataSubmit) return;

    const realSubmitInput = dataSubmit.querySelector('input[type="submit"]');
    if (!realSubmitInput) return;

    // ✅ FIX : Ne met required QUE sur les inputs normaux, PAS sur radio/checkbox
    validateFields.forEach((fieldGroup) => {
      if (fieldGroup.getAttribute('data-required') === 'true') {
        const inputs = fieldGroup.querySelectorAll("input:not([type='radio']):not([type='checkbox']), textarea, select");
        inputs.forEach((input) => {
          input.setAttribute('required', 'required');
        });
      }
    });

    function isSpam() {
      const currentTime = new Date().getTime();
      return currentTime - startTime < 5000;
    }

    function validateAndStartLiveValidationForAll() {
      let allValid = true;
      let firstInvalidField = null;

      validateFields.forEach((fieldGroup) => {
        const input = fieldGroup.querySelector('input, textarea, select');
        const radioCheckboxes = fieldGroup.querySelectorAll('input[type="radio"], input[type="checkbox"]');

        if (!input && radioCheckboxes.length === 0) return;

        if (input && input.type !== 'radio' && input.type !== 'checkbox') {
          input.__validationStarted = true;
        }

        if (radioCheckboxes.length > 0) {
          radioCheckboxes.forEach((inp) => {
            inp.__validationStarted = true;
          });
        }

        updateFieldStatus(fieldGroup);

        if (!isValid(fieldGroup)) {
          allValid = false;
          if (!firstInvalidField) {
            firstInvalidField = input || radioCheckboxes[0];
          }
        }
      });

      if (!allValid && firstInvalidField) {
        firstInvalidField.focus();
      }

      return allValid;
    }

    function isValid(fieldGroup) {
      const radioInputs = fieldGroup.querySelectorAll('input[type="radio"]');
      const checkboxInputs = fieldGroup.querySelectorAll('input[type="checkbox"]');

      // ✅ Radio validation
      if (radioInputs.length > 0) {
        // Check if fieldGroup has data-required="true"
        const isRequired = fieldGroup.getAttribute('data-required') === 'true';
        if (!isRequired) return true;

        const checkedCount = Array.from(radioInputs).filter((inp) => inp.checked).length;
        return checkedCount >= 1;
      }

      // ✅ Checkbox validation
      if (checkboxInputs.length > 0) {
        // Check if fieldGroup has data-required="true"
        const isRequired = fieldGroup.getAttribute('data-required') === 'true';
        if (!isRequired) return true;

        // Get min from fieldGroup or parent container (default: 1)
        let min = 1;
        let max = Number.POSITIVE_INFINITY;

        // Check on fieldGroup first
        if (fieldGroup.hasAttribute('min')) {
          min = Number.parseInt(fieldGroup.getAttribute('min'));
        }
        if (fieldGroup.hasAttribute('max')) {
          max = Number.parseInt(fieldGroup.getAttribute('max'));
        }

        // ✅ Fallback: check on parent with data-checkbox="group" or similar
        const checkboxContainer = fieldGroup.querySelector('[min], [max]');
        if (checkboxContainer) {
          if (checkboxContainer.hasAttribute('min')) {
            min = Number.parseInt(checkboxContainer.getAttribute('min'));
          }
          if (checkboxContainer.hasAttribute('max')) {
            max = Number.parseInt(checkboxContainer.getAttribute('max'));
          }
        }

        const checkedCount = Array.from(checkboxInputs).filter((inp) => inp.checked).length;
        return checkedCount >= min && checkedCount <= max;
      }

      // Regular input validation
      const input = fieldGroup.querySelector('input, textarea, select');
      if (!input) return false;

      let valid = true;
      const value = input.value.trim();

      if (input.tagName.toLowerCase() === 'select') {
        if (value === '' || value === 'disabled' || value === 'null' || value === 'false') {
          valid = false;
        }
      } else if (input.type === 'email') {
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        valid = emailPattern.test(value);
      } else if (input.hasAttribute('required')) {
        valid = value.length > 0;
      }

      return valid;
    }

    function updateFieldStatus(fieldGroup) {
      const radioInputs = fieldGroup.querySelectorAll('input[type="radio"]');
      const checkboxInputs = fieldGroup.querySelectorAll('input[type="checkbox"]');

      if (radioInputs.length > 0 || checkboxInputs.length > 0) {
        const allInputs = radioInputs.length > 0 ? radioInputs : checkboxInputs;
        const valid = isValid(fieldGroup);

        if (valid) {
          allInputs.forEach((inp) => {
            inp.classList.add('has-success');
            inp.classList.remove('has-error');
          });
        } else {
          allInputs.forEach((inp) => {
            inp.classList.remove('has-success');
          });

          const anyInputValidationStarted = Array.from(allInputs).some((inp) => inp.__validationStarted);
          if (anyInputValidationStarted) {
            allInputs.forEach((inp) => {
              inp.classList.add('has-error');
            });
          } else {
            allInputs.forEach((inp) => {
              inp.classList.remove('has-error');
            });
          }
        }
      } else {
        const input = fieldGroup.querySelector('input, textarea, select');
        if (!input) return;

        const valid = isValid(fieldGroup);

        if (valid) {
          input.classList.add('has-success');
          input.classList.remove('has-error');
        } else {
          input.classList.remove('has-success');
          if (input.__validationStarted) {
            input.classList.add('has-error');
          } else {
            input.classList.remove('has-error');
          }
        }
      }
    }

    validateFields.forEach((fieldGroup) => {
      const select = fieldGroup.querySelector('select');
      if (select) {
        const options = select.querySelectorAll('option');
        options.forEach((option) => {
          if (option.value === '' || option.value === 'disabled' || option.value === 'null' || option.value === 'false') {
            option.setAttribute('disabled', 'disabled');
          }
        });
      }
    });

    validateFields.forEach((fieldGroup) => {
      const input = fieldGroup.querySelector('input, textarea, select');
      const radioInputs = fieldGroup.querySelectorAll('input[type="radio"]');
      const checkboxInputs = fieldGroup.querySelectorAll('input[type="checkbox"]');

      if (radioInputs.length > 0 || checkboxInputs.length > 0) {
        const allInputs = radioInputs.length > 0 ? radioInputs : checkboxInputs;
        allInputs.forEach((inp) => {
          inp.__validationStarted = false;

          inp.addEventListener('change', () => {
            requestAnimationFrame(() => {
              const checkedCount = Array.from(allInputs).filter((i) => i.checked).length;

              if (!inp.__validationStarted && checkedCount >= 1) {
                allInputs.forEach((i) => (i.__validationStarted = true));
              }

              if (inp.__validationStarted) {
                updateFieldStatus(fieldGroup);
              }
            });
          });

          inp.addEventListener('blur', () => {
            inp.__validationStarted = true;
            updateFieldStatus(fieldGroup);
          });
        });
      } else if (input) {
        input.__validationStarted = false;

        if (input.tagName.toLowerCase() === 'select') {
          input.addEventListener('change', () => {
            input.__validationStarted = true;
            updateFieldStatus(fieldGroup);
          });
        } else {
          input.addEventListener('input', () => {
            const value = input.value.trim();

            if (!input.__validationStarted) {
              if (input.type === 'email') {
                if (isValid(fieldGroup)) input.__validationStarted = true;
              } else if (value.length > 0) {
                input.__validationStarted = true;
              }
            }

            if (input.__validationStarted) {
              updateFieldStatus(fieldGroup);
            }
          });

          input.addEventListener('blur', () => {
            input.__validationStarted = true;
            updateFieldStatus(fieldGroup);
          });
        }
      }
    });

    dataSubmit.addEventListener('click', () => {
      if (validateAndStartLiveValidationForAll()) {
        if (isSpam()) {
          alert('Form submitted too quickly. Please try again.');
          return;
        }
        realSubmitInput.click();
      }
    });

    formGroup.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && event.target.tagName !== 'TEXTAREA') {
        event.preventDefault();
        if (validateAndStartLiveValidationForAll()) {
          if (isSpam()) {
            alert('Form submitted too quickly. Please try again.');
            return;
          }
          realSubmitInput.click();
        }
      }
    });
  });
}

/* ================================================================== */
/* INIT FUNCTIONS                                                     */
/* ================================================================== */

/* ---------- GLOBAL SCRIPTS ---------- */
function initGlobalScripts() {
  // Systèmes de fond
  initPageVisibility();
  initDisposables();
  initObserverHub();

  // Composants globaux
  initLenis();
  initLenisCheckScrollUpDown();
  has('.menu-button') && initMobileMenu();
}

/* ---------- PAGE SCRIPTS ---------- */
function initPageScripts() {
  has('[data-split]') && initSplit();
  has('[data-dropdown="item"]') && initFaq();
  has('[data-current-year]') && initCurrentYear();
  has('[data-modal="group"]') && initModal();
  has('[data-form="group"]') && initFormValidation();
  if (lenis) lenis.resize();
  ScrollTrigger.refresh();
}

/* ================================================================== */
/* PAGE LOAD ANIMATION                                                */
/* ================================================================== */

/* ---------- PAGE LOAD ANIMATION ---------- */
function runPageLoadAnimation() {
  // --- C'est ici que tu peux ajouter tes animations GSAP ---
  // Exemple :
  // const tl = gsap.timeline({
  //   onComplete: () => {
  //     document.body.classList.add("body-ready");
  //   }
  // });
  // tl.from("[data-load-heading]", { yPercent: 100, stagger: 0.1 });
  // --- Fin de l'exemple ---

  // Pour l'instant, on ajoute juste la classe
  document.body.classList.add('body-ready');
}

/* ================================================================== */
/* LAUNCH (Gestion du resize)                                         */
/* ================================================================== */

/* ---------- FONT LOADING & RESIZE HANDLER ---------- */
if (document.fonts?.ready) {
  document.fonts.ready.then(() => {
    window.addEventListener(
      'resize',
      debounceOnWidthChange(() => {
        if (lenis) lenis.resize();
        ScrollTrigger.refresh();
      }, 350)
    );
  });
} else {
  setTimeout(() => {
    window.addEventListener(
      'resize',
      debounceOnWidthChange(() => {
        if (lenis) lenis.resize();
        ScrollTrigger.refresh();
      }, 350)
    );
  }, 100);
}

/* ================================================================== */
/* QUICKLINK PREFETCHING                                              */
/* ================================================================== */

/* ---------- QUICKLINK INIT ---------- */
function initQuicklink() {
  if (!window.quicklink) return;

  const runQuicklink = window.requestIdleCallback || ((cb) => setTimeout(cb, 2000));

  runQuicklink(() => {
    quicklink.listen({
      limit: 2,
      throttle: 500,
      ignores: [
        /\/api\/?/,
        /\.zip$/i,
        (uri) => uri.includes('#'),
      ],
    });
  });
}

/* ================================================================== */
/* APPLICATION RUN                                                    */
/* ================================================================== */

/* ---------- APPLICATION RUN ---------- */
function main() {
  initGlobalScripts();
  initPageScripts();
  runPageLoadAnimation();
}
main();
