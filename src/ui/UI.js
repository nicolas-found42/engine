
export class UI {
  constructor(handlers) {
    this.handlers = handlers;
    this.el = {
      canvas: document.getElementById('viewport'),
      startBtn: document.getElementById('start-btn'),
      startLabel: document.getElementById('start-label'),
      startState: document.getElementById('start-state'),
      rpmSlider: document.getElementById('rpm-slider'),
      rpmSetpoint: document.getElementById('rpm-setpoint'),
      rpmNumber: document.getElementById('rpm-number'),
      rpmArc: document.getElementById('rpm-arc'),
      torque: document.getElementById('torque-value'),
      cam: document.getElementById('cam-value'),
      crank: document.getElementById('crank-value'),
      load: document.getElementById('load-value'),
      status: document.getElementById('engine-status'),
      statusLabel: document.getElementById('engine-status-label'),
      slowBadge: document.getElementById('slow-badge'),
      timeScale: document.getElementById('time-scale-label'),
      gaugeTicks: document.getElementById('gauge-ticks'),
      firingChips: document.getElementById('firing-chips'),
      cutawayBtn: document.getElementById('cutaway-btn'),
      explodeBtn: document.getElementById('explode-btn'),
      slowmoBtn: document.getElementById('slowmo-btn'),
      assembleBtn: document.getElementById('assemble-btn'),
      orbitBtn: document.getElementById('orbit-btn'),
      walkBtn: document.getElementById('walk-btn'),
      resetBtn: document.getElementById('reset-btn'),
      inspector: document.getElementById('inspector'),
      inspectorCategory: document.getElementById('inspector-category'),
      inspectorIndex: document.getElementById('inspector-index'),
      inspectorName: document.getElementById('inspector-name'),
      inspectorSubtitle: document.getElementById('inspector-subtitle'),
      inspectorDescription: document.getElementById('inspector-description'),
      inspectorSpecs: document.getElementById('inspector-specs'),
      closeInspector: document.getElementById('close-inspector'),
      callout: document.getElementById('part-callout'),
      calloutName: document.getElementById('callout-name'),
      tooltip: document.getElementById('part-tooltip'),
      walkOverlay: document.getElementById('walk-overlay'),
      walkTitle: document.getElementById('walk-title'),
      walkDescription: document.getElementById('walk-description'),
      crosshair: document.getElementById('crosshair'),
      hint: document.getElementById('hint-text'),
      toast: document.getElementById('toast'),
      helpPanel: document.getElementById('help-panel'),
      infoBtn: document.getElementById('info-btn'),
      closeHelp: document.getElementById('close-help'),
      menuBtn: document.getElementById('menu-btn'),
      brandMark: document.getElementById('brand-mark-text'),
      brandSubtitle: document.getElementById('brand-subtitle'),
      camLabel: document.getElementById('cam-label'),
      firingCaption: document.getElementById('firing-caption'),
      firingLabel: document.getElementById('firing-label'),
      rpmScale: document.getElementById('rpm-scale'),
      gaugeLabels: document.getElementById('gauge-labels'),
      menu: document.getElementById('engine-menu'),
      menuGrid: document.getElementById('menu-grid'),
      menuResume: document.getElementById('menu-resume'),
      menuLoading: document.getElementById('menu-loading'),
      menuLoadingLabel: document.getElementById('menu-loading-label'),
    };
    this.meta = { sliderMax: 4000, redline: 4000, sliderStep: 10 };
    this.chips = [];
    this.activeChip = -1;
    this.partVisible = false;
    this.lastCallout = { x: 0, y: 0, flip: false, name: '' };
    this.toastTimer = null;
    this.buildTicks();
    this.bindEvents();
    this.setRpm(900, 900);
  }

  buildTicks() {
    const ns = 'http://www.w3.org/2000/svg';
    const cx = 100;
    const cy = 92;
    const r = 78;
    for (let i = 0; i <= 20; i += 1) {
      const t = i / 20;
      const angle = (140 + 260 * t) * (Math.PI / 180);
      const major = i % 5 === 0;
      const inner = r - (major ? 15 : 9);
      const outer = r - 6;
      const line = document.createElementNS(ns, 'line');
      line.setAttribute('x1', (cx + Math.cos(angle) * inner).toFixed(2));
      line.setAttribute('y1', (cy + Math.sin(angle) * inner).toFixed(2));
      line.setAttribute('x2', (cx + Math.cos(angle) * outer).toFixed(2));
      line.setAttribute('y2', (cy + Math.sin(angle) * outer).toFixed(2));
      line.setAttribute('opacity', major ? '0.9' : '0.45');
      this.el.gaugeTicks.appendChild(line);
    }
  }

  /** Re-skin the HUD for the engine that is currently mounted. */
  setEngine(meta) {
    this.meta = meta;
    document.title = meta.pageTitle;
    this.el.brandMark.textContent = meta.brand;
    this.el.brandSubtitle.textContent = meta.subtitle;
    this.el.camLabel.textContent = meta.camLabel;
    this.el.firingCaption.textContent = meta.firing.caption;
    this.el.firingLabel.textContent = meta.firing.label;
    this.el.firingChips.innerHTML = '';
    this.chips = [];
    this.activeChip = -1;
    this.el.firingChips.style.setProperty('--chips', String(meta.firing.chips.length));
    for (const label of meta.firing.chips) {
      const chip = document.createElement('div');
      chip.className = 'firing-chip';
      chip.textContent = label;
      chip.dataset.cylinder = label;
      this.el.firingChips.appendChild(chip);
      this.chips.push(chip);
    }
    this.el.rpmSlider.max = String(meta.sliderMax);
    this.el.rpmSlider.step = String(meta.sliderStep ?? 10);
    this.el.rpmScale.innerHTML = meta.rpmScale.map((v) => `<span>${v}</span>`).join('');
    this.el.gaugeLabels.innerHTML = meta.gaugeLabels.map((v) => `<span>${v}</span>`).join('');
  }

  // ----------------------------------------------------------------- Menu

  buildMenu(engines, onSelect) {
    this.el.menuGrid.innerHTML = '';
    engines.forEach((mod, i) => {
      const meta = mod.meta;
      const card = document.createElement('button');
      card.className = 'menu-card';
      card.dataset.engine = meta.id;
      card.innerHTML = `
        <span class="menu-card-art" data-art="${meta.id}"></span>
        <span class="menu-card-index">0${i + 1}</span>
        <span class="menu-card-head"><strong>${meta.name}</strong><em>${meta.headline}</em></span>
        <span class="menu-card-summary">${meta.summary}</span>
        <span class="menu-card-specs">${meta.cardSpecs
          .map(([k, v]) => `<span><small>${k}</small><b>${v}</b></span>`)
          .join('')}</span>
        <span class="menu-card-cta">LOAD INTO CELL 07 <kbd>${i + 1}</kbd></span>`;
      card.addEventListener('click', () => onSelect(meta.id));
      this.el.menuGrid.appendChild(card);
    });
  }

  setMenuArt(id, node) {
    const holder = this.el.menuGrid.querySelector(`[data-art="${id}"]`);
    if (holder) {
      holder.innerHTML = '';
      holder.appendChild(node);
    }
  }

  setMenuCurrent(id) {
    for (const card of this.el.menuGrid.children) {
      card.classList.toggle('current', card.dataset.engine === id);
    }
    this.el.menuResume.hidden = !id;
  }

  showMenu(show = true) {
    this.el.menu.classList.toggle('open', show);
    document.body.classList.toggle('menu-open', show);
    if (show) this.el.menuGrid.querySelector('.menu-card')?.focus?.();
  }

  isMenuOpen() {
    return this.el.menu.classList.contains('open');
  }

  setLoading(label) {
    this.el.menuLoading.hidden = !label;
    if (label) this.el.menuLoadingLabel.textContent = label;
  }

  bindEvents() {
    const h = this.handlers;
    this.el.startBtn.addEventListener('click', () => h.onToggleEngine());
    this.el.rpmSlider.addEventListener('input', (e) => {
      const value = Number(e.target.value);
      this.setSliderFill(value);
      this.el.rpmSetpoint.textContent = String(value);
      h.onRpmChange(value);
    });
    this.el.cutawayBtn.addEventListener('click', () => h.onToggleCutaway());
    this.el.explodeBtn.addEventListener('click', () => h.onToggleExplode());
    this.el.slowmoBtn.addEventListener('click', () => h.onToggleSlowmo());
    this.el.assembleBtn.addEventListener('click', () => h.onAssemble());
    this.el.orbitBtn.addEventListener('click', () => h.onCameraMode('orbit'));
    this.el.walkBtn.addEventListener('click', () => h.onCameraMode('walk'));
    this.el.resetBtn.addEventListener('click', () => h.onResetCamera());
    this.el.closeInspector.addEventListener('click', () => h.onClearSelection());
    this.el.infoBtn.addEventListener('click', () => this.toggleHelp());
    this.el.closeHelp.addEventListener('click', () => this.toggleHelp(false));
    this.el.menuBtn.addEventListener('click', () => h.onOpenMenu());
    this.el.menuResume.addEventListener('click', () => h.onResumeMenu());
    this.setSliderFill(900);
  }

  setSliderFill(value) {
    const pct = Math.max(0, Math.min(1, value / this.meta.sliderMax)) * 100;
    this.el.rpmSlider.style.setProperty('--fill', `${pct}%`);
    this.el.rpmSlider.value = String(value);
  }

  setRpm(setpoint, liveRpm) {
    this.el.rpmSetpoint.textContent = String(Math.round(setpoint));
    this.setSliderFill(setpoint);
    this.el.rpmNumber.textContent = String(Math.round(liveRpm)).padStart(4, '0');
    const pct = Math.max(0, Math.min(1, liveRpm / this.meta.sliderMax));
    this.el.rpmArc.style.strokeDasharray = `${(pct * 100).toFixed(2)} 100`;
  }

  setTelemetry({ rpm, setpoint, torque, cam, crank, load, firingIndex }) {
    this.setRpm(setpoint, rpm);
    this.el.torque.textContent = String(Math.round(torque));
    this.el.cam.textContent = String(Math.round(cam));
    this.el.crank.textContent = String(Math.round(((crank % 360) + 360) % 360));
    this.el.load.textContent = String(Math.round(load));
    this.setFiring(firingIndex);
  }

  setFiring(index) {
    if (this.activeChip === index) return;
    if (this.activeChip >= 0) this.chips[this.activeChip]?.classList.remove('active');
    this.activeChip = index;
    if (index >= 0) this.chips[index]?.classList.add('active');
  }

  setRunning(running, timeScale = 1) {
    this.el.startBtn.classList.toggle('is-running', running);
    this.el.startBtn.setAttribute('aria-pressed', String(running));
    this.el.startLabel.textContent = running ? 'STOP ENGINE' : 'START ENGINE';
    this.el.startState.textContent = running ? 'RUN' : 'OFF';
    this.el.status.classList.toggle('running', running);
    this.el.statusLabel.textContent = running ? 'ENGINE RUNNING' : 'STANDBY';
    this.el.slowBadge.classList.toggle('active', timeScale < 0.5);
    this.el.timeScale.textContent = `${timeScale.toFixed(2)}×`;
    if (!running) this.setFiring(-1);
  }

  setTimeScale(timeScale) {
    const slow = timeScale < 0.5;
    this.el.timeScale.textContent = `${timeScale.toFixed(2)}×`;
    this.el.slowBadge.classList.toggle('active', slow);
    this.el.slowmoBtn.setAttribute('aria-pressed', String(slow));
  }

  setCutaway(active) {
    this.el.cutawayBtn.setAttribute('aria-pressed', String(active));
  }

  setExploded(active) {
    this.el.explodeBtn.setAttribute('aria-pressed', String(active));
    this.el.assembleBtn.style.opacity = active ? '1' : '0.55';
  }

  setSlowmo(active) {
    this.el.slowmoBtn.setAttribute('aria-pressed', String(active));
  }

  setCameraMode(mode, locked) {
    const walk = mode === 'walk';
    this.el.orbitBtn.classList.toggle('active', !walk);
    this.el.walkBtn.classList.toggle('active', walk);
    this.el.orbitBtn.setAttribute('aria-pressed', String(!walk));
    this.el.walkBtn.setAttribute('aria-pressed', String(walk));
    this.el.walkOverlay.hidden = !walk || locked;
    this.el.crosshair.hidden = !walk || !locked;
    this.el.hint.textContent = walk
      ? 'W A S D WALK · MOUSE LOOK · SHIFT SPRINT · V ORBIT'
      : 'DRAG ORBIT · SCROLL ZOOM · CLICK INSPECT';
    if (walk && !locked) {
      this.el.walkTitle.textContent = 'CLICK TO LOOK AROUND';
      this.el.walkDescription.textContent =
        'WASD to walk · Mouse to look · Shift to move faster · V to return to orbit';
    }
  }

  showInspector(part, index) {
    this.el.inspector.hidden = false;
    this.el.inspectorCategory.textContent = part.category ?? 'COMPONENT';
    this.el.inspectorIndex.textContent = String(index + 1).padStart(2, '0');
    this.el.inspectorName.textContent = part.name;
    this.el.inspectorSubtitle.textContent = part.subtitle;
    this.el.inspectorDescription.textContent = part.description;
    this.el.inspectorSpecs.innerHTML = '';
    for (const spec of part.specs) {
      const span = document.createElement('span');
      span.textContent = spec;
      this.el.inspectorSpecs.appendChild(span);
    }
  }

  hideInspector() {
    this.el.inspector.hidden = true;
    this.el.callout.hidden = true;
    this.partVisible = false;
  }

  showCallout(name, x, y, flip) {
    const el = this.el.callout;
    if (el.hidden) el.hidden = false;
    if (this.lastCallout.name !== name) this.el.calloutName.textContent = name;
    this.lastCallout = { x, y, flip };
    el.classList.toggle('flip', flip);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  }

  hideCallout() {
    this.el.callout.hidden = true;
  }

  showHover(name, x, y) {
    const el = this.el.tooltip;
    if (!name) {
      el.hidden = true;
      this.el.canvas.classList.remove('hovering');
      return;
    }
    el.hidden = false;
    el.textContent = name;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    this.el.canvas.classList.add('hovering');
  }

  toast(message, duration = 2200) {
    const el = this.el.toast;
    el.textContent = message;
    el.classList.add('show');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => el.classList.remove('show'), duration);
  }

  toggleHelp(force) {
    const show = force ?? this.el.helpPanel.hidden;
    this.el.helpPanel.hidden = !show;
  }

  isHelpOpen() {
    return !this.el.helpPanel.hidden;
  }

  setLocked(locked) {
    this.el.walkOverlay.hidden = !(this.el.walkBtn.classList.contains('active') && !locked);
    this.el.crosshair.hidden = !(this.el.walkBtn.classList.contains('active') && locked);
    if (this.el.walkBtn.classList.contains('active') && !locked) {
      this.el.walkTitle.textContent = 'CLICK TO LOOK AROUND';
    }
  }
}
