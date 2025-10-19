/*! Lightweight Lightbox with Zoom & Pan (vanilla JS) */
(function () {
  const STATE = {
    isOpen: false,
    scale: 1,
    minScale: 1,
    maxScale: 5,
    translateX: 0,
    translateY: 0,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    startTranslateX: 0,
    startTranslateY: 0,
    pinchStartDistance: 0,
    pinchStartScale: 1
  };

  let overlayEl, stageEl, imgEl, closeBtn, controlsEl, zoomInBtn, zoomOutBtn, resetBtn, zoomIndicatorEl;

  function createOverlay() {
    overlayEl = document.createElement('div');
    overlayEl.className = 'lb-overlay';
    overlayEl.setAttribute('role', 'dialog');
    overlayEl.setAttribute('aria-modal', 'true');
    overlayEl.setAttribute('aria-hidden', 'true');

    closeBtn = document.createElement('button');
    closeBtn.className = 'lb-close';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.innerHTML = '&times;';

    stageEl = document.createElement('div');
    stageEl.className = 'lb-stage';

    imgEl = document.createElement('img');
    imgEl.className = 'lb-image';
    imgEl.alt = '';

    stageEl.appendChild(imgEl);

    controlsEl = document.createElement('div');
    controlsEl.className = 'lb-controls';

    zoomOutBtn = document.createElement('button');
    zoomOutBtn.className = 'lb-button';
    zoomOutBtn.type = 'button';
    zoomOutBtn.textContent = '−';
    zoomOutBtn.setAttribute('aria-label', 'Zoom out');

    resetBtn = document.createElement('button');
    resetBtn.className = 'lb-button';
    resetBtn.type = 'button';
    resetBtn.textContent = 'Reset';
    resetBtn.setAttribute('aria-label', 'Reset zoom and position');

    zoomInBtn = document.createElement('button');
    zoomInBtn.className = 'lb-button';
    zoomInBtn.type = 'button';
    zoomInBtn.textContent = '+';
    zoomInBtn.setAttribute('aria-label', 'Zoom in');

    controlsEl.appendChild(zoomOutBtn);
    controlsEl.appendChild(resetBtn);
    controlsEl.appendChild(zoomInBtn);

    zoomIndicatorEl = document.createElement('div');
    zoomIndicatorEl.className = 'lb-zoom-indicator';
    zoomIndicatorEl.textContent = '100%';

    overlayEl.appendChild(closeBtn);
    overlayEl.appendChild(stageEl);
    overlayEl.appendChild(controlsEl);
    overlayEl.appendChild(zoomIndicatorEl);

    document.body.appendChild(overlayEl);

    // Close interactions
    closeBtn.addEventListener('click', close);
    overlayEl.addEventListener('click', (e) => {
      if (e.target === overlayEl) close();
    });
    window.addEventListener('keydown', (e) => {
      if (!STATE.isOpen) return;
      if (e.key === 'Escape') close();
    });

    // Zoom buttons
    zoomInBtn.addEventListener('click', () => smoothZoom(1.2));
    zoomOutBtn.addEventListener('click', () => smoothZoom(1/1.2));
    resetBtn.addEventListener('click', resetTransform);

    // Double click to toggle zoom 1x/2x
    stageEl.addEventListener('dblclick', () => {
      if (STATE.scale > 1) {
        resetTransform();
      } else {
        setScale(2);
      }
    });

    // Wheel to zoom
    stageEl.addEventListener('wheel', (e) => {
      e.preventDefault();
      const direction = e.deltaY < 0 ? 1 : -1;
      const factor = direction > 0 ? 1.15 : 1/1.15;
      smoothZoom(factor);
    }, { passive: false });

    // Drag to pan
    stageEl.addEventListener('mousedown', onDragStart);
    window.addEventListener('mousemove', onDragMove);
    window.addEventListener('mouseup', onDragEnd);

    // Touch: 1-finger pan, 2-finger pinch
    stageEl.addEventListener('touchstart', onTouchStart, { passive: false });
    stageEl.addEventListener('touchmove', onTouchMove, { passive: false });
    stageEl.addEventListener('touchend', onTouchEnd);
  }

  function updateZoomIndicator() {
    zoomIndicatorEl.textContent = Math.round(STATE.scale * 100) + '%';
  }

  function applyTransform() {
    imgEl.style.transform = `translate(${STATE.translateX}px, ${STATE.translateY}px) scale(${STATE.scale})`;
    updateZoomIndicator();
  }

  function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }

  function setScale(nextScale) {
    STATE.scale = clamp(nextScale, STATE.minScale, STATE.maxScale);
    if (STATE.scale === STATE.minScale) {
      STATE.translateX = 0;
      STATE.translateY = 0;
    }
    applyTransform();
  }

  function smoothZoom(multiplier) {
    setScale(STATE.scale * multiplier);
  }

  function resetTransform() {
    STATE.scale = 1;
    STATE.translateX = 0;
    STATE.translateY = 0;
    applyTransform();
  }

  function open(src, alt) {
    if (!overlayEl) createOverlay();
    imgEl.src = src;
    imgEl.alt = alt || '';
    overlayEl.setAttribute('aria-hidden', 'false');
    STATE.isOpen = true;
    resetTransform();
    // Focus close for accessibility
    setTimeout(() => closeBtn.focus(), 0);
  }

  function close() {
    if (!overlayEl) return;
    overlayEl.setAttribute('aria-hidden', 'true');
    STATE.isOpen = false;
  }

  // Drag handlers
  function onDragStart(e) {
    if (STATE.scale <= 1) return; // no pan at 1x
    STATE.isDragging = true;
    stageEl.classList.add('dragging');
    STATE.dragStartX = e.clientX;
    STATE.dragStartY = e.clientY;
    STATE.startTranslateX = STATE.translateX;
    STATE.startTranslateY = STATE.translateY;
  }

  function onDragMove(e) {
    if (!STATE.isDragging) return;
    e.preventDefault();
    const dx = e.clientX - STATE.dragStartX;
    const dy = e.clientY - STATE.dragStartY;
    STATE.translateX = STATE.startTranslateX + dx;
    STATE.translateY = STATE.startTranslateY + dy;
    applyTransform();
  }

  function onDragEnd() {
    if (!STATE.isDragging) return;
    STATE.isDragging = false;
    stageEl.classList.remove('dragging');
  }

  // Touch handlers
  function getDistance(t1, t2) {
    const dx = t2.clientX - t1.clientX;
    const dy = t2.clientY - t1.clientY;
    return Math.hypot(dx, dy);
  }

  function onTouchStart(e) {
    if (e.touches.length === 2) {
      e.preventDefault();
      STATE.pinchStartDistance = getDistance(e.touches[0], e.touches[1]);
      STATE.pinchStartScale = STATE.scale;
    } else if (e.touches.length === 1) {
      if (STATE.scale <= 1) return;
      STATE.isDragging = true;
      stageEl.classList.add('dragging');
      STATE.dragStartX = e.touches[0].clientX;
      STATE.dragStartY = e.touches[0].clientY;
      STATE.startTranslateX = STATE.translateX;
      STATE.startTranslateY = STATE.translateY;
    }
  }

  function onTouchMove(e) {
    if (e.touches.length === 2) {
      e.preventDefault();
      const currentDistance = getDistance(e.touches[0], e.touches[1]);
      const ratio = currentDistance / (STATE.pinchStartDistance || currentDistance);
      setScale(STATE.pinchStartScale * ratio);
    } else if (e.touches.length === 1 && STATE.isDragging) {
      e.preventDefault();
      const dx = e.touches[0].clientX - STATE.dragStartX;
      const dy = e.touches[0].clientY - STATE.dragStartY;
      STATE.translateX = STATE.startTranslateX + dx;
      STATE.translateY = STATE.startTranslateY + dy;
      applyTransform();
    }
  }

  function onTouchEnd(e) {
    if (e.touches.length === 0) {
      STATE.isDragging = false;
      stageEl.classList.remove('dragging');
    }
  }

  // Add zoom icon overlays to thumbnails (.image wrappers) and bind clicks
  function enhanceThumbnails() {
    const candidates = document.querySelectorAll('.image img, img[data-lightbox]');
    candidates.forEach((img) => {
      // Avoid duplicate binding
      if (img.dataset.lbBound === '1') return;
      img.dataset.lbBound = '1';

      const wrapper = img.closest('.image') || img.parentElement;
      if (wrapper && !wrapper.querySelector('.lightbox-zoom-icon')) {
        const icon = document.createElement('span');
        icon.className = 'lightbox-zoom-icon';
        wrapper.appendChild(icon);
      }

      img.style.cursor = 'zoom-in';
      img.addEventListener('click', () => open(img.currentSrc || img.src, img.alt));
      img.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === img) {
          e.preventDefault();
          open(img.currentSrc || img.src, img.alt);
        }
      });
      img.setAttribute('tabindex', '0');
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', 'Open image in lightbox');
    });
  }

  // Auto-init after DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhanceThumbnails);
  } else {
    enhanceThumbnails();
  }
})();
