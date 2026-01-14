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
/* ----------------- BASIC TABS ----------------- */
function initBasicTabs(container = document) {
  const LEAVING_DURATION = 0.6;

  const groups = container.querySelectorAll('[data-tabs="group"]');
  if (!groups.length) return;

  groups.forEach((group) => {
    const nav = group.querySelector('[data-tabs="nav"]');
    const buttons = group.querySelectorAll('[data-tabs="button"]');
    const bg = group.querySelector('[data-tabs="bg"]');
    const progressBars = group.querySelectorAll('[data-tabs="progress"]');
    const paneLists = group.querySelectorAll('[data-tabs="pane-list"]');

    if (!buttons.length || !paneLists.length) return;

    const enableAutoplay = group.dataset.tabsAutoplay === 'true';
    const autoplayDuration = (parseInt(group.dataset.tabsAutoplayDuration) || 5000) / 1000;
    let progressAnimation = null;

    let activeIndex = 0;
    let isAnimating = false;

    function updateBg(index) {
      if (!window.Flip || !bg || !nav) return;
      const activeBtn = buttons[index];
      window.Flip.fit(bg, activeBtn, {
        duration: typeof durations !== 'undefined' ? durations.xs : 0.3,
        ease: typeof easings !== 'undefined' ? easings.smooth : 'back.out(1.7)',
      });
    }

    function animateProgress(index) {
      if (progressAnimation) progressAnimation.kill();

      const progressElement = progressBars[index];
      if (!progressElement) return;

      gsap.set(progressElement, { scaleX: 0, transformOrigin: 'left center' });

      progressAnimation = gsap.to(progressElement, {
        scaleX: 1,
        duration: autoplayDuration,
        ease: 'none',
        onComplete: () => {
          setActiveTab((index + 1) % buttons.length);
        },
      });
    }

    function setPanesStatus(targetIndex, status) {
      paneLists.forEach((list) => {
        const panes = list.querySelectorAll('[data-tabs="pane"]');
        const targetPane = panes[targetIndex];
        if (targetPane) {
          targetPane.setAttribute('data-tabs-status', status);
        }
      });
    }

    function setActiveTab(index) {
      if (isAnimating || index === activeIndex) return;

      if (progressAnimation) progressAnimation.kill();

      if (enableAutoplay && progressBars.length > 0) {
        gsap.set(progressBars, { scaleX: 0 });
      }

      isAnimating = true;
      const previousIndex = activeIndex;
      activeIndex = index;

      setPanesStatus(previousIndex, 'leaving');

      setPanesStatus(index, 'active');

      buttons.forEach((btn, i) => {
        btn.setAttribute('data-tabs-status', i === index ? 'active' : 'inactive');
      });

      updateBg(index);

      const timeoutDuration = LEAVING_DURATION * 1000;

      const timeout = setTimeout(() => {
        setPanesStatus(previousIndex, 'inactive');
        isAnimating = false;

        if (window.lenis) window.lenis.resize();
        if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();

        if (enableAutoplay) {
          animateProgress(index);
        }
      }, timeoutDuration);

      if (window.activeTimeouts) {
        window.activeTimeouts.push(timeout);
      }
    }

    const initialActiveAttr = Array.from(buttons).findIndex((btn) => btn.getAttribute('data-tabs-status') === 'active' || btn.classList.contains('active'));
    const startIndex = initialActiveAttr >= 0 ? initialActiveAttr : 0;

    buttons.forEach((btn, i) => {
      btn.setAttribute('data-tabs-status', i === startIndex ? 'active' : 'inactive');
      btn.classList.remove('active');
    });

    paneLists.forEach((list) => {
      const panes = list.querySelectorAll('[data-tabs="pane"]');
      panes.forEach((pane, i) => {
        pane.setAttribute('data-tabs-status', i === startIndex ? 'active' : 'inactive');
        pane.classList.remove('active', 'closing');
      });
    });

    activeIndex = startIndex;

    gsap.delayedCall(0.05, () => updateBg(startIndex));

    if (enableAutoplay) {
      if (progressBars.length > 0 && progressBars.length !== buttons.length) {
        console.warn('Tabs autoplay: mismatch buttons vs progress bars');
      } else if (progressBars.length > 0) {
        animateProgress(startIndex);
      }
    }

    const clickHandlers = [];
    buttons.forEach((btn, index) => {
      const handler = () => setActiveTab(index);
      btn.addEventListener('click', handler);
      clickHandlers.push({ btn, handler });
    });

    let resizeTimer;
    const resizeHandler = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        updateBg(activeIndex);
      }, 250);
    };
    window.addEventListener('resize', resizeHandler);

    if (window.addDisposable) {
      window.addDisposable(() => {
        clickHandlers.forEach(({ btn, handler }) => {
          btn.removeEventListener('click', handler);
        });
        window.removeEventListener('resize', resizeHandler);
        clearTimeout(resizeTimer);
        if (progressAnimation) progressAnimation.kill();
      });
    }
  });
}

/* ---------- BUNNY PLAYER ---------- */
function initBunnyPlayer(container = document) {
  // Sécurité si $$ n'est pas dispo, on utilise querySelectorAll
  const players = container.querySelectorAll('[data-bunny-player-init]');
  if (!players.length) return;

  // --- 1. Global Helpers (Définis une seule fois) ---
  if (!window.__bunnyPlayers) {
    window.__bunnyPlayers = new Map();

    window.playPlayerById = function (id, options) {
      const r = window.__bunnyPlayers.get(id);
      if (r) {
        const n = options && void 0 !== options.startAt ? options.startAt : null;
        r.autoCloseOnEnd = true;
        if (r._closeTimer) {
          clearTimeout(r._closeTimer);
          r._closeTimer = null;
        }
        if (r.isLazy && !r.isAttached()) r.attach();
        if (null != n) {
          let o = r.helpers.parseTime(n);
          if (null != o) {
            try {
              if (isFinite(r.video.duration)) {
                o = Math.max(0, Math.min(r.video.duration, o));
              }
              r.video.currentTime = o;
            } catch (t) {}
          }
        }
        // Stop scroll when player opens
        if (window.lenis) window.lenis.stop();
        r.player.setAttribute('data-player-open', 'true');
        r.setActivated(true);
        r.setStatus('loading');
        r.safePlay(r.video);
      }
    };

    window.closePlayerById = function (id) {
      const e = window.__bunnyPlayers.get(id);
      if (e) {
        e.autoCloseOnEnd = false;
        if (e._closeTimer) clearTimeout(e._closeTimer);
        e.player.setAttribute('data-player-open', 'false');
        // Restore scroll immediately when closing starts
        if (window.lenis) window.lenis.start();
        e._closeTimer = setTimeout(function () {
          try {
            e.video.pause();
          } catch (t) {}
          try {
            e.video.currentTime = 0;
          } catch (t) {}
          e.setActivated(false);
          e.setStatus('paused');
          e._closeTimer = null;
        }, 900);
      }
    };
  }

  // --- 2. Helpers Utilitaires (Scoped) ---
  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }
  function formatTime(e) {
    if (!isFinite(e) || e < 0) return '00:00';
    var a = Math.floor(e),
      r = Math.floor(a / 3600),
      n = Math.floor((a % 3600) / 60),
      o = a % 60;
    return r > 0 ? r + ':' + pad2(n) + ':' + pad2(o) : pad2(n) + ':' + pad2(o);
  }
  function parseTime(t) {
    if (!t && 0 !== t) return null;
    if (((t = ('' + t).trim()), /^\d+(\.\d+)?$/.test(t))) return parseFloat(t);
    var e = t.split(':').map(Number);
    return e.some(isNaN) ? null : 3 === e.length ? 3600 * e[0] + 60 * e[1] + e[2] : 2 === e.length ? 60 * e[0] + e[1] : null;
  }
  function setText(t, e) {
    t.forEach((n) => (n.textContent = e));
  }
  function bestLevel(levels) {
    if (!levels || !levels.length) return null;
    return levels.reduce((t, e) => ((e.width || 0) > (t.width || 0) ? e : t), levels[0]);
  }
  function resolveUrl(base, rel) {
    try {
      return new URL(rel, base).toString();
    } catch (_) {
      return rel;
    }
  }

  // --- 3. Initialisation par Player ---
  players.forEach(function (player) {
    const disposables = [];
    function addListener(target, type, handler, options) {
      target.addEventListener(type, handler, options);
      disposables.push(() => target.removeEventListener(type, handler, options));
    }

    var src = player.getAttribute('data-player-src');
    if (!src) return;

    var video = player.querySelector('video');
    if (!video) return;

    var playerId = player.getAttribute('data-player-id');

    // Reset initial
    try {
      video.pause();
    } catch (_) {}
    try {
      video.removeAttribute('src');
      video.load();
    } catch (_) {}

    // --- Local Helpers ---
    function setStatus(s) {
      if (player.getAttribute('data-player-status') !== s) {
        player.setAttribute('data-player-status', s);
      }
    }
    function setMutedState(v) {
      video.muted = !!v;
      player.setAttribute('data-player-muted', video.muted ? 'true' : 'false');
    }
    function setFsAttr(v) {
      player.setAttribute('data-player-fullscreen', v ? 'true' : 'false');
    }
    function setActivated(v) {
      player.setAttribute('data-player-activated', v ? 'true' : 'false');
    }
    function safePlay(video) {
      var p = video.play();
      if (p && typeof p.then === 'function') p.catch(function () {});
    }

    if (!player.hasAttribute('data-player-activated')) setActivated(false);

    // --- Elements ---
    var timeline = player.querySelector('[data-player-timeline]');
    var progressBar = player.querySelector('[data-player-progress]');
    var bufferedBar = player.querySelector('[data-player-buffered]');
    var handle = player.querySelector('[data-player-timeline-handle]');
    var timeDurationEls = player.querySelectorAll('[data-player-time-duration]');
    var timeProgressEls = player.querySelectorAll('[data-player-time-progress]');

    // --- Config ---
    var updateSize = player.getAttribute('data-player-update-size');
    var lazyMode = player.getAttribute('data-player-lazy');
    var isLazyTrue = lazyMode === 'true';
    var isLazyMeta = lazyMode === 'meta';
    var autoplay = player.getAttribute('data-player-autoplay') === 'true';
    var initialMuted = player.getAttribute('data-player-muted') === 'true';
    var pendingPlay = false;
    var lastPauseBy = '';

    if (autoplay) {
      setMutedState(true);
      video.loop = true;
    } else {
      setMutedState(initialMuted);
    }

    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.playsInline = true;
    if (typeof video.disableRemotePlayback !== 'undefined') video.disableRemotePlayback = true;
    if (autoplay) video.autoplay = false;

    var isSafariNative = !!video.canPlayType('application/vnd.apple.mpegurl');
    var canUseHlsJs = !!(window.Hls && Hls.isSupported()) && !isSafariNative;

    // --- Ratio & Meta Helpers ---
    function setBeforeRatio(player, updateSize, w, h) {
      if (updateSize !== 'true' || !w || !h) return;
      var n = player.querySelector('[data-player-before]');
      if (n) n.style.paddingTop = (h / w) * 100 + '%';

      if (h > w) {
        player.classList.add('cc-mobile');
      } else {
        player.classList.remove('cc-mobile');
      }
    }

    function maybeSetRatioFromVideo(player, updateSize, video) {
      if (updateSize !== 'true') return;
      var r = player.querySelector('[data-player-before]');
      if (!r) return;
      if (!(r.style.paddingTop && '0%' !== r.style.paddingTop) && video.videoWidth && video.videoHeight) {
        setBeforeRatio(player, updateSize, video.videoWidth, video.videoHeight);
      }
    }

    if (updateSize === 'true' && !isLazyMeta) {
      if (!isLazyTrue) {
        var prev = video.preload;
        video.preload = 'metadata';
        var onMeta2 = function () {
          setBeforeRatio(player, updateSize, video.videoWidth, video.videoHeight);
          video.removeEventListener('loadedmetadata', onMeta2);
          video.preload = prev || '';
        };
        video.addEventListener('loadedmetadata', onMeta2, { once: true });
        video.src = src;
      }
    }

    // --- Unified Meta Fetcher ---
    function getSourceMeta(src, useHlsJs) {
      return new Promise(function (resolve) {
        if (useHlsJs && window.Hls && Hls.isSupported()) {
          try {
            var tmp = new Hls();
            var out = { width: 0, height: 0, duration: NaN };
            tmp.on(Hls.Events.MANIFEST_PARSED, function (e, data) {
              var lvls = (data && data.levels) || tmp.levels || [];
              var best = bestLevel(lvls);
              if (best && best.width && best.height) {
                out.width = best.width;
                out.height = best.height;
              }
            });
            tmp.on(Hls.Events.LEVEL_LOADED, function (e, data) {
              if (data && data.details && isFinite(data.details.totalduration)) {
                out.duration = data.details.totalduration;
              }
            });
            var cleanup = function () {
              try {
                tmp.destroy();
              } catch (_) {}
              resolve(out);
            };
            tmp.on(Hls.Events.ERROR, cleanup);
            tmp.on(Hls.Events.LEVEL_LOADED, cleanup);
            tmp.loadSource(src);
            return;
          } catch (_) {
            resolve({ width: 0, height: 0, duration: NaN });
            return;
          }
        }
        fetch(src, { credentials: 'omit', cache: 'no-store' })
          .then(function (r) {
            if (!r.ok) throw new Error('master');
            return r.text();
          })
          .then(function (master) {
            var lines = master.split(/\r?\n/);
            var bestW = 0,
              bestH = 0,
              firstMedia = null,
              lastInf = null;
            for (var i = 0; i < lines.length; i++) {
              var line = lines[i];
              if (line.indexOf('#EXT-X-STREAM-INF:') === 0) lastInf = line;
              else if (lastInf && line && line[0] !== '#') {
                if (!firstMedia) firstMedia = line.trim();
                var m = /RESOLUTION=(\d+)x(\d+)/.exec(lastInf);
                if (m) {
                  var w = parseInt(m[1], 10),
                    h = parseInt(m[2], 10);
                  if (w > bestW) {
                    bestW = w;
                    bestH = h;
                  }
                }
                lastInf = null;
              }
            }
            if (!firstMedia) {
              resolve({ width: bestW || 0, height: bestH || 0, duration: NaN });
              return;
            }
            var mediaUrl = resolveUrl(src, firstMedia);
            return fetch(mediaUrl, { credentials: 'omit', cache: 'no-store' })
              .then((r) => (r.ok ? r.text() : ''))
              .then((mediaText) => {
                var dur = 0,
                  re = /#EXTINF:([\d.]+)/g,
                  m;
                while ((m = re.exec(mediaText))) dur += parseFloat(m[1]);
                resolve({ width: bestW || 0, height: bestH || 0, duration: dur });
              });
          })
          .catch(function () {
            resolve({ width: 0, height: 0, duration: NaN });
          });
      });
    }

    function fetchMetaOnce() {
      getSourceMeta(src, canUseHlsJs).then(function (meta) {
        if (meta.width && meta.height) setBeforeRatio(player, updateSize, meta.width, meta.height);
        if (timeDurationEls.length && isFinite(meta.duration) && meta.duration > 0) {
          setText(timeDurationEls, formatTime(meta.duration));
        }
        readyIfIdle(player, pendingPlay);
      });
    }

    function readyIfIdle(player, pendingPlay) {
      if (!pendingPlay && player.getAttribute('data-player-activated') !== 'true' && player.getAttribute('data-player-status') === 'idle') {
        player.setAttribute('data-player-status', 'ready');
      }
    }

    // --- Attachment Logic ---
    var isAttached = false;
    function attachMediaOnce() {
      if (isAttached) return;
      isAttached = true;
      if (player._hls) {
        try {
          player._hls.destroy();
        } catch (_) {}
        player._hls = null;
      }

      if (isSafariNative) {
        video.preload = isLazyTrue || isLazyMeta ? 'auto' : video.preload;
        video.src = src;
        video.addEventListener(
          'loadedmetadata',
          function () {
            readyIfIdle(player, pendingPlay);
            if (updateSize === 'true') setBeforeRatio(player, updateSize, video.videoWidth, video.videoHeight);
            if (timeDurationEls.length) setText(timeDurationEls, formatTime(video.duration));
          },
          { once: true }
        );
      } else if (canUseHlsJs) {
        var hls = new Hls({ maxBufferLength: 10 });
        hls.attachMedia(video);
        hls.on(Hls.Events.MEDIA_ATTACHED, function () {
          hls.loadSource(src);
        });
        hls.on(Hls.Events.MANIFEST_PARSED, function () {
          readyIfIdle(player, pendingPlay);
          if (updateSize === 'true') {
            var lvls = hls.levels || [];
            var best = bestLevel(lvls);
            if (best && best.width && best.height) setBeforeRatio(player, updateSize, best.width, best.height);
          }
        });
        hls.on(Hls.Events.LEVEL_LOADED, function (e, data) {
          if (data && data.details && isFinite(data.details.totalduration)) {
            if (timeDurationEls.length) setText(timeDurationEls, formatTime(data.details.totalduration));
          }
        });
        player._hls = hls;
      } else {
        video.src = src;
      }
    }

    // --- OPTIMISATION FIX: Gestion Lazy vs Autoplay ---
    // Si autoplay est activé, on n'attend pas le Lazy Meta pour charger,
    // car l'IntersectionObserver va lancer attachMediaOnce() de toute façon.
    // Cela évite de bloquer ou de faire double requête.
    if (autoplay) {
      video.preload = 'none'; // Sera géré par l'Observer
    } else {
      if (isLazyMeta) {
        fetchMetaOnce();
        video.preload = 'none';
      } else if (isLazyTrue) {
        video.preload = 'none';
      } else {
        attachMediaOnce();
      }
    }

    // --- Controls ---
    function togglePlay() {
      if (video.paused || video.ended) {
        if ((isLazyTrue || isLazyMeta) && !isAttached) attachMediaOnce();
        pendingPlay = true;
        lastPauseBy = '';
        setStatus('loading');
        safePlay(video);
      } else {
        lastPauseBy = 'manual';
        video.pause();
      }
    }

    function toggleMute() {
      video.muted = !video.muted;
      player.setAttribute('data-player-muted', video.muted ? 'true' : 'false');
    }

    function toggleFullscreen() {
      const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      if (isFs || video.webkitDisplayingFullscreen) {
        if (document.exitFullscreen) document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        else if (video.webkitExitFullscreen) video.webkitExitFullscreen();
      } else {
        if (player.requestFullscreen) player.requestFullscreen();
        else if (video.requestFullscreen) video.requestFullscreen();
        else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      }
    }

    // --- Listeners Management ---
    addListener(player, 'click', function (e) {
      var btn = e.target.closest('[data-player-control]');
      if (!btn || !player.contains(btn)) return;
      var type = btn.getAttribute('data-player-control');
      if (type === 'play' || type === 'pause' || type === 'playpause') togglePlay();
      else if (type === 'mute') toggleMute();
      else if (type === 'fullscreen') toggleFullscreen();
      else if (type === 'reset') {
        btn.classList.add('rotating');
        setTimeout(() => btn.classList.remove('rotating'), 300);

        if ((isLazyTrue || isLazyMeta) && !isAttached) {
          attachMediaOnce();
          setStatus('loading');
        }

        try {
          video.currentTime = 0;
        } catch (_) {}

        updateProgressVisuals();
        updateTimeTexts();

        lastPauseBy = '';

        pendingPlay = true;
        safePlay(video);
      }
    });

    addListener(
      player,
      'click',
      (e) => {
        const btn = e.target.closest('[data-player-control-set-time]');
        if (!btn || !player.contains(btn)) return;
        let n = parseTime(btn.getAttribute('data-player-control-set-time'));
        if (n !== null) {
          if ((!isLazyTrue && !isLazyMeta) || isAttached || !pendingPlay) {
            if (!isAttached) attachMediaOnce();
          }
          if (isFinite(video.duration)) n = Math.max(0, Math.min(video.duration, n));
          try {
            video.currentTime = n;
          } catch (_) {}
          if (!video.paused && !video.ended) safePlay(video);
        }
      },
      { passive: true }
    );

    // --- RAF & Visuals ---
    var rafId;
    function updateProgressVisuals() {
      if (!video.duration) return;
      var playedPct = (video.currentTime / video.duration) * 100;
      if (progressBar) progressBar.style.transform = 'translateX(' + (-100 + playedPct) + '%)';
      if (handle) handle.style.left = playedPct + '%';
    }
    function loop() {
      updateProgressVisuals();
      if (!video.paused && !video.ended) rafId = requestAnimationFrame(loop);
    }

    function updateTimeTexts() {
      if (timeDurationEls.length) setText(timeDurationEls, formatTime(video.duration));
      if (timeProgressEls.length) setText(timeProgressEls, formatTime(video.currentTime));
    }

    addListener(video, 'timeupdate', updateTimeTexts);
    addListener(video, 'loadedmetadata', function () {
      updateTimeTexts();
      maybeSetRatioFromVideo(player, updateSize, video);
    });
    addListener(video, 'loadeddata', function () {
      maybeSetRatioFromVideo(player, updateSize, video);
    });
    addListener(video, 'playing', function () {
      maybeSetRatioFromVideo(player, updateSize, video);
    });
    addListener(video, 'durationchange', updateTimeTexts);

    function updateBufferedBar() {
      if (!bufferedBar || !video.duration || !video.buffered.length) return;
      var end = video.buffered.end(video.buffered.length - 1);
      var buffPct = (end / video.duration) * 100;
      bufferedBar.style.transform = 'translateX(' + (-100 + buffPct) + '%)';
    }
    addListener(video, 'progress', updateBufferedBar);
    addListener(video, 'loadedmetadata', updateBufferedBar);
    addListener(video, 'durationchange', updateBufferedBar);

    // Video Events
    addListener(video, 'play', function () {
      setActivated(true);
      cancelAnimationFrame(rafId);
      loop();
      setStatus('playing');
    });
    addListener(video, 'playing', function () {
      pendingPlay = false;
      setStatus('playing');
    });
    addListener(video, 'pause', function () {
      pendingPlay = false;
      cancelAnimationFrame(rafId);
      updateProgressVisuals();
      setStatus('paused');
    });
    addListener(video, 'waiting', function () {
      setStatus('loading');
    });
    addListener(video, 'canplay', function () {
      readyIfIdle(player, pendingPlay);
    });
    addListener(video, 'ended', function () {
      pendingPlay = false;
      cancelAnimationFrame(rafId);
      updateProgressVisuals();
      setStatus('paused');
      setActivated(false);

      const pid = player._playerId || '';
      if (pid) {
        const instance = window.__bunnyPlayers.get(pid);
        if (instance && instance.autoCloseOnEnd) window.closePlayerById(pid);
      }
    });

    // --- Scrubbing ---
    if (timeline) {
      var dragging = false,
        wasPlaying = false,
        targetTime = 0,
        lastSeekTs = 0,
        seekThrottle = 180,
        rect = null;
      const onResize = function () {
        if (!dragging) rect = null;
      };
      addListener(window, 'resize', onResize);

      function getFractionFromX(x) {
        if (!rect) rect = timeline.getBoundingClientRect();
        var f = (x - rect.left) / rect.width;
        if (f < 0) f = 0;
        if (f > 1) f = 1;
        return f;
      }
      function previewAtFraction(f) {
        if (!video.duration) return;
        var pct = f * 100;
        if (progressBar) progressBar.style.transform = 'translateX(' + (-100 + pct) + '%)';
        if (handle) handle.style.left = pct + '%';
        if (timeProgressEls.length) setText(timeProgressEls, formatTime(f * video.duration));
      }
      function maybeSeek(now) {
        if (!video.duration) return;
        if (now - lastSeekTs < seekThrottle) return;
        lastSeekTs = now;
        video.currentTime = targetTime;
      }
      function onPointerDown(e) {
        if (!video.duration) return;
        dragging = true;
        wasPlaying = !video.paused && !video.ended;
        if (wasPlaying) video.pause();
        player.setAttribute('data-timeline-drag', 'true');
        rect = timeline.getBoundingClientRect();
        var f = getFractionFromX(e.clientX);
        targetTime = f * video.duration;
        previewAtFraction(f);
        maybeSeek(performance.now());
        if (timeline.setPointerCapture) timeline.setPointerCapture(e.pointerId);
        window.addEventListener('pointermove', onPointerMove, { passive: false });
        window.addEventListener('pointerup', onPointerUp, { passive: true });
        e.preventDefault();
      }
      function onPointerMove(e) {
        if (!dragging) return;
        var f = getFractionFromX(e.clientX);
        targetTime = f * video.duration;
        previewAtFraction(f);
        maybeSeek(performance.now());
        e.preventDefault();
      }
      function onPointerUp() {
        if (!dragging) return;
        dragging = false;
        player.setAttribute('data-timeline-drag', 'false');
        rect = null;
        video.currentTime = targetTime;
        if (wasPlaying) safePlay(video);
        else {
          updateProgressVisuals();
          updateTimeTexts();
        }
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
      }
      addListener(timeline, 'pointerdown', onPointerDown, { passive: false });
      if (handle) addListener(handle, 'pointerdown', onPointerDown, { passive: false });
    }

    // Hover Logic
    var hoverTimer;
    var hoverHideDelay = 3000;
    function setHover(state) {
      if (player.getAttribute('data-player-hover') !== state) player.setAttribute('data-player-hover', state);
    }
    function scheduleHide() {
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(function () {
        setHover('idle');
      }, hoverHideDelay);
    }
    function wakeControls() {
      setHover('active');
      scheduleHide();
    }

    addListener(player, 'pointerdown', wakeControls);
    addListener(document, 'fullscreenchange', wakeControls);
    addListener(document, 'webkitfullscreenchange', wakeControls);

    var trackingMove = false;
    function onPointerMoveGlobal(e) {
      var r = player.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) wakeControls();
    }
    addListener(player, 'pointerenter', function () {
      wakeControls();
      if (!trackingMove) {
        trackingMove = true;
        window.addEventListener('pointermove', onPointerMoveGlobal, { passive: true });
      }
    });
    addListener(player, 'pointerleave', function () {
      setHover('idle');
      clearTimeout(hoverTimer);
      if (trackingMove) {
        trackingMove = false;
        window.removeEventListener('pointermove', onPointerMoveGlobal);
      }
    });

    // Autoplay IO - Use Observer Hub for better performance
    let ioDispose = null;
    if (autoplay && window.observeWith) {
      ioDispose = window.observeWith(player, { threshold: 0.1 }, (entry) => {
        const inView = entry.isIntersecting;

        if (inView) {
          if ((isLazyTrue || isLazyMeta) && !isAttached) attachMediaOnce();
          if (lastPauseBy === 'manual') return;

          if (video.paused) {
            lastPauseBy = '';
            pendingPlay = true;
            setStatus('loading');
            safePlay(video);
          } else {
            setStatus('playing');
          }
        } else {
          if (!video.paused && !video.ended) {
            lastPauseBy = 'io';
            video.pause();
            setStatus('paused');
          }
        }
      });
    }

    // Register
    if (playerId) {
      player._playerId = playerId;
      window.__bunnyPlayers.set(playerId, {
        id: playerId,
        player,
        video,
        helpers: { parseTime: parseTime },
        setActivated,
        setStatus,
        safePlay,
        attach: attachMediaOnce,
        isLazy: isLazyTrue || isLazyMeta,
        isAttached: () => isAttached,
      });
    }

    // ❌ SUPPRIMÉ : Cette fonction n'était pas définie et faisait planter la boucle
    // initBunnyPlayerMirror(player, video);

    // CLEANUP
    window.addDisposable(() => {
      try {
        video.pause();
      } catch (_) {}
      cancelAnimationFrame(rafId);
      clearTimeout(hoverTimer);
      if (player._hls) {
        try {
          player._hls.destroy();
        } catch (_) {}
        player._hls = null;
      }
      if (ioDispose) ioDispose();
      disposables.forEach((off) => off());
      if (trackingMove) window.removeEventListener('pointermove', onPointerMoveGlobal);
      if (playerId && window.__bunnyPlayers) window.__bunnyPlayers.delete(playerId);
    });
  });

  // --- 4. Global Listeners ---
  if (!window.__bunnyGlobalListeners) {
    window.__bunnyGlobalListeners = true;

    document.addEventListener(
      'click',
      function (t) {
        var e = t.target.closest('[data-player-control-open]');
        if (e) window.playPlayerById(e.getAttribute('data-player-control-open'), { startAt: e.getAttribute('data-player-start') });
        var n = t.target.closest('[data-player-control-close]');
        if (n) window.closePlayerById(n.getAttribute('data-player-control-close'));
      },
      true
    );

    document.addEventListener('keydown', function (t) {
      if ('Escape' === t.key || 'Esc' === t.key) {
        var e = null;
        window.__bunnyPlayers.forEach((p) => {
          if ('true' === p.player.getAttribute('data-player-open')) e = p;
        });
        if (e) window.closePlayerById(e.id);
      }
    });
  }
}

/* ---------- SWIPER GENERAL (Dynamic Attributes) ---------- */
function initSwiperGeneral(container = document) {
  const groups = container.querySelectorAll('[data-swiper="group"]');
  if (groups.length === 0) return;

  const Swiper = window.Swiper;
  const instances = [];

  groups.forEach((group) => {
    const swiperEl = group.querySelector('.swiper-group');
    if (!swiperEl || swiperEl.swiper) return;

    const prevBtn = group.querySelector('[data-swiper="prev"]');
    const nextBtn = group.querySelector('[data-swiper="next"]');
    const pagination = group.querySelector('[data-swiper="pagination"]');

    const viewAttr = group.dataset.swiperView;
    let desktopView = 1.5;
    let mobileView = 1.15;
    if (viewAttr) {
      const views = viewAttr.split(',').map((v) => {
        const trimmed = v.trim();
        return trimmed === 'auto' ? 'auto' : parseFloat(trimmed);
      });
      if (views.length >= 2) {
        desktopView = views[0];
        mobileView = views[1];
      } else if (views.length === 1) {
        desktopView = views[0];
      }
    }

    const spaceAttr = group.dataset.swiperSpace;
    let desktopSpace = 20;
    let mobileSpace = 16;

    if (spaceAttr) {
      const spaces = spaceAttr.split(',').map((v) => parseFloat(v.trim()));
      if (spaces.length >= 2) {
        desktopSpace = spaces[0];
        mobileSpace = spaces[1];
      } else if (spaces.length === 1) {
        desktopSpace = spaces[0];
      }
    }

    const isCentered = group.dataset.swiperCenter !== 'false';
    const direction = group.dataset.swiperDirection === 'vertical' ? 'vertical' : 'horizontal';
    const hasAutoplay = group.dataset.swiperAutoplay === 'true';
    const hasLoop = group.dataset.swiperLoop === 'true';
    const isDisabled = group.dataset.swiperDisabled === 'true';

    const initialAttr = group.dataset.swiperInitial;
    let initialSlideIndex = isCentered ? 1 : 0;

    if (initialAttr !== undefined) {
      const parsedIndex = parseInt(initialAttr, 10);
      if (!isNaN(parsedIndex)) {
        initialSlideIndex = parsedIndex;
      }
    }

    const config = {
      slidesPerView: mobileView,
      spaceBetween: mobileSpace,
      direction: direction,
      loop: hasLoop,
      centeredSlides: isCentered,
      initialSlide: initialSlideIndex,

      grabCursor: !isDisabled,
      allowTouchMove: !isDisabled,
      simulateTouch: !isDisabled,
      speed: 450,

      slideActiveClass: 'active',
      slideNextClass: 'next',
      slidePrevClass: 'prev',

      breakpoints: {
        992: {
          slidesPerView: desktopView,
          spaceBetween: desktopSpace,
        },
      },
    };

    if (hasAutoplay) {
      config.autoplay = {
        delay: 4000,
        disableOnInteraction: false,
        pauseOnMouseEnter: true,
      };
    }

    if (prevBtn && nextBtn) {
      config.navigation = {
        prevEl: prevBtn,
        nextEl: nextBtn,
      };
    }

    if (pagination) {
      config.pagination = {
        el: pagination,
        clickable: true,
        type: 'bullets',
      };
    }

    const swiperInstance = new Swiper(swiperEl, config);
    instances.push(swiperInstance);
  });

  window.addDisposable(() => {
    instances.forEach((sw) => sw.destroy(true, true));
    instances.length = 0;
  });
}
/* ---------- RANGE SLIDER ---------- */
function initRangeSlider(container = document) {
  const groups = $$('[data-range="group"]', container);
  if (!groups.length) return;

  groups.forEach((group) => {
    const sliderWrapper = $('[data-range="wrapper"]', group);
    const input = $('[data-range="input"]', group);
    const tooltipText = $('[data-range="tooltip-text"]', group);

    if (!sliderWrapper || !input) return;

    const updateSlider = () => {
      const val = parseFloat(input.value);
      const min = parseFloat(input.min) || 0;
      const max = parseFloat(input.max) || 100;
      const percent = ((val - min) / (max - min)) * 100;

      sliderWrapper.style.setProperty('--value', val);
      sliderWrapper.style.setProperty('--min', min);
      sliderWrapper.style.setProperty('--max', max);
      sliderWrapper.style.setProperty('--percent', percent);

      if (tooltipText) {
        tooltipText.textContent = val;
      }
    };

    updateSlider();

    const handleInput = () => {
      updateSlider();
      const event = new CustomEvent('range-change', {
        detail: {
          name: input.name,
          id: input.id,
          value: input.value,
          group: group,
        },
        bubbles: true,
      });
      input.dispatchEvent(event);
    };

    input.addEventListener('input', handleInput);

    if (window.addDisposable) {
      window.addDisposable(() => {
        input.removeEventListener('input', handleInput);
      });
    }
  });
}

/* ---------- AFFILIATE CALCULATOR ---------- */
function initAffiliate(container = document) {
  const PRICE_PER_AFFILIATE = 27;

  const groups = $$('[data-affi="group"]', container);
  if (!groups.length) return;

  groups.forEach((group) => {
    const affiNumber = $('[data-affi="affiliate-number"]', group);
    const revMonthlyEl = $('[data-affi="affiliate-revenue-monthly"]', group);
    const rangeInput = $('[data-range="input"]', group);

    const update = (e) => {
      const val = parseFloat(e.detail.value);

      if (affiNumber) affiNumber.textContent = val;

      if (revMonthlyEl) {
        const res = val * PRICE_PER_AFFILIATE;
        revMonthlyEl.textContent = parseFloat(res.toFixed(2));
      }
    };

    group.addEventListener('range-change', update);

    if (rangeInput) {
      update({ detail: { value: rangeInput.value } });
    }

    if (window.addDisposable) {
      window.addDisposable(() => {
        group.removeEventListener('range-change', update);
      });
    }
  });
}
/* ----------------------- WALL OF LOVE ----------------------- */
function initWallOfLove(container = document) {
  const wallWrappers = container.querySelectorAll('[data-wall="group"]');
  if (!wallWrappers.length) return;

  wallWrappers.forEach((wrapper) => {
    const heightElement = wrapper.querySelector('[data-wall="wrapper"]');
    const button = wrapper.querySelector('[data-wall="button"]');

    if (!heightElement || !button) return;

    button.addEventListener('click', (e) => {
      e.preventDefault();

      // Ajouter la classe active immédiatement
      wrapper.classList.add('active');

      // Animer la hauteur vers auto
      gsap.to(heightElement, {
        height: 'auto',
        duration: durations.s || 0.3,
        ease: easings.smooth || 'power2.out',
        onComplete: () => {
          // Refresh ScrollTrigger après l'animation
          if (typeof ScrollTrigger !== 'undefined') {
            ScrollTrigger.refresh();
          }
        },
      });
    });
  });
}

/* ---------- FILTER SEARCH ---------- */
function initFilterSearch(container = document) {
  const groups = $$('[data-filter-search="group"]', container);
  if (!groups.length) return;

  const TRANSITION_DELAY = 300;
  const DEBOUNCE_DELAY = 150;

  groups.forEach((group) => {
    const input = $('[data-filter-search-input]', group) || $('[data-live-search-input]', group);
    const buttons = $$('[data-filter-target]', group);
    const items = $$('[data-filter-name]', group);
    const notFound = $('[data-filter-search-not-found]', group) || $('[data-live-search-not-found]', group);

    if (!items.length) return;

    let bg = null;
    if (buttons.length > 0 && window.Flip) {
      bg = document.createElement('div');
      bg.className = 'filters_btn__bg';
      buttons[0].appendChild(bg);
    }

    const updateBg = () => {
      if (!bg || !window.Flip) return;
      const activeBtn = buttons.find((btn) => btn.getAttribute('data-filter-status') === 'active');
      if (!activeBtn) return;
      window.Flip.fit(bg, activeBtn, {
        duration: durations.xs,
        ease: easings.smooth,
      });
    };

    let activeFilter = 'all';
    let searchQuery = '';
    let debounceTimer = null;

    items.forEach((item) => {
      const collectors = $$('[data-filter-name-collect]', item);
      if (!collectors.length) return;
      const seen = new Set();
      const out = [];
      collectors.forEach((c) => {
        const v = (c.getAttribute('data-filter-name-collect') || '').trim().toLowerCase();
        if (v && !seen.has(v)) {
          seen.add(v);
          out.push(v);
        }
      });
      if (out.length) item.setAttribute('data-filter-name', out.join(' '));
    });

    const itemTokens = new Map();
    items.forEach((el) => {
      const tokens = (el.getAttribute('data-filter-name') || '').toLowerCase().split(/\s+/).filter(Boolean);
      itemTokens.set(el, new Set(tokens));
    });

    const itemSearchText = new Map();
    items.forEach((el) => {
      const nameEl = $('[data-filter-search-name]', el);
      const keywordsEl = $('[data-filter-search-keywords]', el);
      const name = nameEl ? nameEl.textContent.toLowerCase() : '';
      const keywords = keywordsEl ? keywordsEl.textContent.toLowerCase() : '';
      itemSearchText.set(el, name + ' ' + keywords);
    });

    const matchesFilter = (el) => activeFilter === 'all' || itemTokens.get(el).has(activeFilter);

    const matchesSearch = (el) => {
      if (!searchQuery) return true;
      const text = itemSearchText.get(el);
      const words = searchQuery.split(/\s+/).filter(Boolean);
      return words.every((word) => text.includes(word));
    };

    const setItemState = (el, visible) => {
      const next = visible ? 'active' : 'not-active';
      if (el.getAttribute('data-filter-status') !== next) {
        el.setAttribute('data-filter-status', next);
        el.setAttribute('aria-hidden', visible ? 'false' : 'true');
      }
    };

    const setButtonState = (btn, active) => {
      const next = active ? 'active' : 'not-active';
      if (btn.getAttribute('data-filter-status') !== next) {
        btn.setAttribute('data-filter-status', next);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      }
    };

    const updateVisibility = (useTransition = false) => {
      let visibleCount = 0;

      items.forEach((el) => {
        if (el._filterTimeout) {
          clearTimeout(el._filterTimeout);
          el._filterTimeout = null;
        }

        const visible = matchesFilter(el) && matchesSearch(el);
        if (visible) visibleCount++;

        const currentState = el.getAttribute('data-filter-status');

        if (useTransition && currentState === 'active' && !visible && TRANSITION_DELAY > 0) {
          el.setAttribute('data-filter-status', 'leaving');
          el._filterTimeout = setTimeout(() => {
            setItemState(el, false);
            el._filterTimeout = null;
          }, TRANSITION_DELAY);
        } else if (useTransition && TRANSITION_DELAY > 0 && currentState !== 'active' && visible) {
          el._filterTimeout = setTimeout(() => {
            setItemState(el, true);
            el._filterTimeout = null;
          }, TRANSITION_DELAY);
        } else {
          setItemState(el, visible);
        }
      });

      buttons.forEach((btn) => {
        const target = (btn.getAttribute('data-filter-target') || '').trim().toLowerCase();
        const isActive = (activeFilter === 'all' && target === 'all') || target === activeFilter;
        setButtonState(btn, isActive);
      });

      if (notFound) {
        const hasQuery = searchQuery.length > 0;
        if (visibleCount === 0 && hasQuery) {
          notFound.style.display = 'block';
          const p = $('p', notFound);
          if (p) p.textContent = `We couldn't find a match for "${searchQuery}" 😕`;
        } else {
          notFound.style.display = 'none';
        }
      }

      if (lenis) lenis.resize();
      ScrollTrigger.refresh();
    };

    const handleFilterClick = (e) => {
      const btn = e.target.closest('[data-filter-target]');
      if (!btn || !group.contains(btn)) return;

      const target = (btn.getAttribute('data-filter-target') || '').trim().toLowerCase();
      activeFilter = !target || target === 'all' ? 'all' : target;

      requestAnimationFrame(() => {
        updateVisibility(true);
        updateBg();
      });
    };

    const handleSearchInput = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        searchQuery = input ? input.value.trim().toLowerCase() : '';
        requestAnimationFrame(() => updateVisibility(false));
      }, DEBOUNCE_DELAY);
    };

    group.addEventListener('click', handleFilterClick);

    if (input) {
      input.addEventListener('input', handleSearchInput);
    }

    const initialActiveBtn = buttons.find((btn) => btn.getAttribute('data-filter-status') === 'active');
    if (initialActiveBtn) {
      activeFilter = (initialActiveBtn.getAttribute('data-filter-target') || 'all').trim().toLowerCase();
    }

    updateVisibility(false);
    gsap.delayedCall(0.05, updateBg);

    if (window.addDisposable) {
      window.addDisposable(() => {
        group.removeEventListener('click', handleFilterClick);
        if (input) input.removeEventListener('input', handleSearchInput);
        clearTimeout(debounceTimer);
        items.forEach((el) => {
          if (el._filterTimeout) clearTimeout(el._filterTimeout);
        });
        if (bg && bg.parentNode) bg.parentNode.removeChild(bg);
      });
    }
  });
}


/* ---------- PRICING CARD ---------- */
function initPricingCard(container = document) {
  const groups = container.querySelectorAll('[data-pricing="group"]');
  if (!groups.length) return;

  groups.forEach((group) => {
    const nav = group.querySelector('[data-pricing="nav"]');
    const buttons = Array.from(group.querySelectorAll('[data-pricing="button"]'));
    const cards = Array.from(group.querySelectorAll('[data-pricing="card"]'));
    const bg = nav?.querySelector('.pricing_btn__bg');

    if (!buttons.length || !cards.length) return;

    const buttonNames = buttons.map((btn) => btn.getAttribute('data-pricing-name'));

    function updateBg(activeBtn) {
      if (!bg || !window.Flip || !activeBtn) return;
      window.Flip.fit(bg, activeBtn, {
        duration: durations.xs,
        ease: easings.smooth,
      });
    }

    function updateColumns(card, targetPrice) {
      const cols = Array.from(card.querySelectorAll('[data-pricing="col"]'));
      if (!cols.length) return;

      const priceStr = String(Math.round(targetPrice));
      const totalCols = cols.length;
      const priceLength = priceStr.length;
      const startIndex = totalCols - priceLength;

      cols.forEach((col, index) => {
        if (index < startIndex) {
          col.setAttribute('data-pricing-status', 'inactive');
          gsap.to(col, { yPercent: 0, duration: 0.5, ease: 'power2.out' });
        } else {
          col.setAttribute('data-pricing-status', 'active');
          const digitChar = priceStr[index - startIndex];
          const digit = parseInt(digitChar, 10);
          gsap.to(col, {
            yPercent: -(digit * 10),
            duration: 1,
            ease: 'back.out(1.2)',
          });
        }
      });
    }

    function getPriceForIndex(card, index) {
      const pricesAttr = card.getAttribute('data-pricing-price') || '';
      const prices = pricesAttr.split(',').map((p) => parseFloat(p.trim()) || 0);
      return prices[index] ?? prices[0] ?? 0;
    }

    function setActiveButton(targetName) {
      const targetIndex = buttonNames.indexOf(targetName);
      if (targetIndex === -1) return;

      buttons.forEach((btn, i) => {
        btn.setAttribute('data-pricing-status', i === targetIndex ? 'active' : 'inactive');
      });

      cards.forEach((card) => {
        card.setAttribute('data-pricing-status', targetName);
        updateColumns(card, getPriceForIndex(card, targetIndex));
      });

      updateBg(buttons[targetIndex]);
    }

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const name = btn.getAttribute('data-pricing-name');
        if (name) setActiveButton(name);
      });
    });

    const initialActiveBtn = buttons.find((btn) => btn.getAttribute('data-pricing-status') === 'active');
    const initialName = initialActiveBtn?.getAttribute('data-pricing-name') || buttonNames[0];
    const initialIndex = buttonNames.indexOf(initialName);

    buttons.forEach((btn, i) => {
      btn.setAttribute('data-pricing-status', i === initialIndex ? 'active' : 'inactive');
    });

    cards.forEach((card) => {
      card.setAttribute('data-pricing-status', initialName);
      const cols = Array.from(card.querySelectorAll('[data-pricing="col"]'));
      gsap.set(cols, { yPercent: 0 });
      updateColumns(card, getPriceForIndex(card, initialIndex));
    });

    gsap.delayedCall(0.05, () => updateBg(buttons[initialIndex]));

    if (window.addDisposable) {
      window.addDisposable(() => {
        buttons.forEach((btn) => {
          btn.removeEventListener('click', () => {});
        });
      });
    }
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
  has('[data-bunny-player-init]') && initBunnyPlayer();
  has('[data-tabs="group"]') && initBasicTabs();
  has('[data-swiper="group"]') && initSwiperGeneral();
  has('[data-range="group"]') && initRangeSlider();
  has('[data-affi="group"]') && initAffiliate();
  has('[data-wall="group"]') && initWallOfLove();
  has('[data-filter-search="group"]') && initFilterSearch();
  has('[data-pricing="group"]') && initPricingCard();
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
/* APPLICATION RUN                                                    */
/* ================================================================== */

/* ---------- APPLICATION RUN ---------- */
function main() {
  initGlobalScripts();
  initPageScripts();
  runPageLoadAnimation();
}
main();
