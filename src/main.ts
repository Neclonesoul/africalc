import './styles.css';
import Decimal from 'decimal.js';
import { CalculatorEngine } from './math/evaluator';
import { CalcError } from './math/types';
import { grouped } from './math/formatting';
import { convert, parseConversionCommand, UNIT_CATEGORIES, unitsFor, UNITS } from './math/units';
import { parseDataset, statistics, type StatisticsResult } from './math/statistics';
import * as finance from './math/finance';
import { bitOperation, formatInteger, parseInteger, type IntegerBase } from './math/programmer';
import { formatComplex, solveEquation } from './math/equations';
import { SCIENTIFIC_CONSTANTS } from './math/constants';
import { compileGraphExpression, sampleGraph, type Viewport } from './graph/sampler';
import { renderGraph, type GraphSeries } from './graph/renderer';
import { addHistory, loadState, newId, saveState } from './lib/storage';
import type { AppSettings, HistoryItem, MemoryItem, SavedState, Theme } from './lib/models';
import { tactileFeedback } from './lib/audio';

type Page = 'calculator' | 'graph' | 'convert' | 'stats' | 'tools' | 'constants' | 'history' | 'about';
type CalcMode = 'standard' | 'scientific' | 'engineering' | 'terminal' | 'tape';
const PAGES: Page[] = ['calculator', 'graph', 'convert', 'stats', 'tools', 'constants', 'history', 'about'];
const pageIcons: Record<Page, string> = { calculator: '⌗', graph: '⌁', convert: '⇄', stats: 'Σ', tools: '◇', constants: 'π', history: '▤', about: 'i' };
const graphColours = ['#52f2d0', '#f2ad3f', '#c455d8'];

const escapeHtml = (value: unknown): string => String(value).replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char]!);
const concise = (value: Decimal.Value, digits = 16): string => new Decimal(value).toSignificantDigits(digits).toString();
const getPage = (): Page => { const hash = location.hash.slice(1) as Page; return PAGES.includes(hash) ? hash : 'calculator'; };

class AfricalcApp {
  private readonly root: HTMLElement;
  private state: SavedState = loadState();
  private engine = new CalculatorEngine();
  private page: Page = getPage();
  private calcMode: CalcMode = 'scientific';
  private expression = '';
  private result = '0';
  private resultDetail = 'READY // ENTER EXPRESSION';
  private error = false;
  private tape: string[] = [];
  private memoryValue = new Decimal(0);
  private statsResult?: StatisticsResult;
  private toolTab: 'finance' | 'programmer' | 'solver' = 'finance';
  private financeResult = '';
  private programmerResult?: ReturnType<typeof formatInteger>;
  private solverResult = '';
  private conversionResult = '';
  private converterCategory = 'Speed';
  private graphExpressions = ['sin(x)', 'x^2 / 8', ''];
  private graphVisible = [true, true, true];
  private graphViewport = { xMin: -10, xMax: 10, yMin: -8, yMax: 8 };
  private graphCursor = '';
  private networkOnline = navigator.onLine;

  constructor(root: HTMLElement) {
    this.root = root;
    this.applySettings();
    if (this.state.settings.persistVariables) {
      for (const [name, value] of Object.entries(this.state.variables)) {
        try { this.engine.evaluate(`${name}=${value}`); } catch { /* ignore corrupt stored values */ }
      }
    }
    this.bindGlobalEvents();
    this.render();
    this.maybeBoot();
  }

  private bindGlobalEvents(): void {
    window.addEventListener('hashchange', () => { this.page = getPage(); this.render(); });
    window.addEventListener('online', () => { this.networkOnline = true; this.renderStatus(); });
    window.addEventListener('offline', () => { this.networkOnline = false; this.renderStatus(); });
    this.root.addEventListener('click', (event) => this.handleClick(event));
    this.root.addEventListener('input', (event) => this.handleInput(event));
    this.root.addEventListener('change', (event) => this.handleChange(event));
    document.addEventListener('keydown', (event) => {
      if (this.page !== 'calculator' || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement;
      if (target.matches('input,textarea,select')) return;
      if (/^[0-9.+\-*/%^()]$/.test(event.key)) { event.preventDefault(); this.insert(event.key); }
      else if (event.key === 'Enter') { event.preventDefault(); this.calculate(); }
      else if (event.key === 'Backspace') { event.preventDefault(); this.deleteCharacter(); }
      else if (event.key === 'Escape') { event.preventDefault(); this.clear(); }
    });
  }

  private render(): void {
    this.root.innerHTML = `
      <div class="machine-frame">
        <header class="machine-head">
          <a href="#calculator" class="brand" aria-label="AFRICALC calculator">
            <span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>
            <span><b>AFRICALC</b><small>COMPUTATION SYSTEM // V1.0.0</small></span>
          </a>
          <button class="theme-cycle compact" data-action="theme" aria-label="Cycle colour theme"><span class="led"></span>${this.state.settings.theme.toUpperCase()}</button>
        </header>
        <div id="status" class="status-bar" role="status">${this.statusMarkup()}</div>
        <main>${this.renderPage()}</main>
        <nav class="dock" aria-label="Primary navigation">
          ${PAGES.slice(0, 7).map((page) => `<a href="#${page}" class="${this.page === page ? 'active' : ''}"><span>${pageIcons[page]}</span>${page === 'tools' ? 'TOOLS' : page.toUpperCase()}</a>`).join('')}
          <a href="#about" class="${this.page === 'about' ? 'active' : ''}"><span>···</span>MORE</a>
        </nav>
      </div>`;
    this.afterRender();
  }

  private statusMarkup(): string {
    return `<span>${this.calcMode.slice(0, 3).toUpperCase()}</span><i>//</i><span>${this.state.settings.angleMode.toUpperCase()}</span><i>//</i><span>DEC${this.state.settings.precision}</span><i>//</i><span>MEM:${String(this.state.memories.length).padStart(2, '0')}</span><i>//</i><span>LOCAL</span><i>//</i><span class="net ${this.networkOnline ? '' : 'offline'}">${this.networkOnline ? 'ONLINE' : 'OFFLINE'} <b></b></span>`;
  }

  private renderStatus(): void { const element = document.querySelector('#status'); if (element) element.innerHTML = this.statusMarkup(); }

  private renderPage(): string {
    switch (this.page) {
      case 'calculator': return this.renderCalculator();
      case 'graph': return this.renderGraphPage();
      case 'convert': return this.renderConverter();
      case 'stats': return this.renderStats();
      case 'tools': return this.renderTools();
      case 'constants': return this.renderConstants();
      case 'history': return this.renderHistory();
      case 'about': return this.renderAbout();
    }
  }

  private renderCalculator(): string {
    const sciKeys = [
      ['SHIFT', 'shift', 'amber'], ['sin', 'sin(', 'fn'], ['cos', 'cos(', 'fn'], ['tan', 'tan(', 'fn'], ['π', 'π', 'fn'], ['xʸ', '^', 'op'],
      ['asin', 'asin(', 'fn'], ['acos', 'acos(', 'fn'], ['atan', 'atan(', 'fn'], ['ln', 'ln(', 'fn'], ['log', 'log(', 'fn'], ['√', 'sqrt(', 'fn']
    ];
    const standardKeys = [
      ['MC', 'mc', 'memory'], ['MR', 'mr', 'memory'], ['M+', 'mplus', 'memory'], ['M−', 'mminus', 'memory'], ['(', '(', 'fn'], [')', ')', 'fn'],
      ['7', '7', 'number'], ['8', '8', 'number'], ['9', '9', 'number'], ['÷', '/', 'op'], ['DEL', 'delete', 'danger'], ['AC', 'clear', 'danger'],
      ['4', '4', 'number'], ['5', '5', 'number'], ['6', '6', 'number'], ['×', '*', 'op'], ['±', 'toggle-sign', 'fn'], ['1/x', 'reciprocal', 'fn'],
      ['1', '1', 'number'], ['2', '2', 'number'], ['3', '3', 'number'], ['−', '-', 'op'], ['%', '%', 'fn'], ['!', '!', 'fn'],
      ['0', '0', 'number wide'], ['.', '.', 'number'], ['EXP', 'e', 'fn'], ['+', '+', 'op'], ['ANS', 'ans', 'memory'], ['=', 'equals', 'equals']
    ];
    return `<section class="workspace calculator-workspace">
      <div class="mode-tabs" role="tablist">${(['standard', 'scientific', 'engineering', 'terminal', 'tape'] as CalcMode[]).map((mode) => `<button data-action="calc-mode" data-value="${mode}" class="${this.calcMode === mode ? 'active' : ''}">${mode === 'engineering' ? 'ENG' : mode.toUpperCase()}</button>`).join('')}</div>
      <div class="display-panel ${this.error ? 'has-error' : ''}">
        <div class="display-top"><span>INPUT CHANNEL 01</span><span>${this.error ? 'FAULT' : 'READY'} <b class="led"></b></span></div>
        <textarea id="expression" aria-label="Mathematical expression" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Type an expression…">${escapeHtml(this.expression)}</textarea>
        <output id="result" aria-live="polite">${escapeHtml(this.result)}</output>
        <div class="result-detail">${escapeHtml(this.resultDetail)}</div>
        <div class="display-motif" aria-hidden="true"></div>
      </div>
      <div class="instrument-strip">
        <button data-action="angle" class="chip">${this.state.settings.angleMode.toUpperCase()}</button>
        <button data-action="display" class="chip">${this.state.settings.displayMode.toUpperCase()}</button>
        <button data-action="precision" class="chip">SIG ${this.state.settings.precision}</button>
        <button data-action="save-memory" class="chip">STORE</button>
        <a href="#history" class="chip">TAPE ${this.state.history.length}</a>
      </div>
      ${this.calcMode === 'terminal' ? this.renderTerminalHint() : this.calcMode === 'tape' ? this.renderTape() : `
        <div class="keypad ${this.calcMode === 'standard' ? 'standard-only' : ''}">
          ${this.calcMode !== 'standard' ? sciKeys.map(([label, value, style]) => this.key(label!, value!, style!)).join('') : ''}
          ${standardKeys.map(([label, value, style]) => this.key(label!, value!, style!)).join('')}
        </div>`}
      <p class="keyboard-note">KEYBOARD // digits + − * / ^ ( ) · Enter calculates · Esc clears · Alt+G graph</p>
    </section>`;
  }

  private key(label: string, value: string, style: string): string { return `<button class="key ${style}" data-key="${escapeHtml(value)}"><span>${escapeHtml(label)}</span></button>`; }
  private renderTerminalHint(): string { return `<div class="terminal-card"><label for="terminal-input">AFRICALC&gt;</label><input id="terminal-input" value="${escapeHtml(this.expression)}" placeholder="120 km/h in m/s" autocomplete="off"/><button data-action="terminal-run">RUN</button><pre>${escapeHtml(this.result === '0' ? 'READY // SAME TRUSTED CORE' : this.result)}</pre><p>Try: <button data-action="demo" data-value="sqrt 625">sqrt 625</button> <button data-action="demo" data-value="mean(4,8,15,16,23,42)">mean(…)</button> <button data-action="demo" data-value="120 km/h in m/s">120 km/h in m/s</button></p></div>`; }
  private renderTape(): string { return `<div class="tape-card"><div class="tape-paper"><b>AFRICALC // CALC TAPE</b>${this.tape.length ? this.tape.map((line) => `<span>${escapeHtml(line)}</span>`).join('') : '<em>NO ENTRIES</em>'}</div><div class="button-row"><button data-action="copy-tape">COPY TAPE</button><button data-action="clear-tape">CLEAR</button></div></div>`; }

  private renderGraphPage(): string {
    return `<section class="workspace"><div class="section-head"><span class="pixel-icon">⌁</span><div><p>FUNCTION INSTRUMENT</p><h1>Graphing field</h1></div><span class="section-code">GPH-2D</span></div>
      <div class="graph-layout"><div class="graph-controls panel">
        ${this.graphExpressions.map((expression, index) => `<label class="graph-expression"><input type="checkbox" data-graph-visible="${index}" ${this.graphVisible[index] ? 'checked' : ''}/><i style="--series:${graphColours[index]}"></i><input data-graph-expression="${index}" value="${escapeHtml(expression)}" aria-label="Graph function ${index + 1}" placeholder="f${index + 1}(x)"/></label>`).join('')}
        <div class="button-row"><button data-action="graph-draw">PLOT</button><button data-action="graph-reset">RESET</button><button data-action="graph-zoom-in">ZOOM +</button><button data-action="graph-zoom-out">ZOOM −</button></div>
        <output id="graph-cursor">${escapeHtml(this.graphCursor || 'CURSOR // MOVE OVER FIELD')}</output>
      </div>
      <div class="graph-screen"><canvas id="graph-canvas" aria-label="Function plot"></canvas><span class="graph-badge">LOCAL RENDER // RAD</span></div></div>
      <p class="field-note">Drag to pan · wheel or buttons to zoom · discontinuities are sampled without joining across large jumps.</p></section>`;
  }

  private renderConverter(): string {
    const category = this.converterCategory;
    const categoryUnits = unitsFor(category);
    return `<section class="workspace"><div class="section-head"><span class="pixel-icon">⇄</span><div><p>CALIBRATED TABLE</p><h1>Unit conversion</h1></div><span class="section-code">SI / IEC</span></div>
      <div class="converter panel"><label>CATEGORY<select id="unit-category">${UNIT_CATEGORIES.map((item) => `<option ${item === category ? 'selected' : ''}>${item}</option>`).join('')}</select></label>
      <div class="convert-grid"><label>FROM<input id="convert-value" inputmode="decimal" value="120"/><select id="unit-from">${categoryUnits.map((item) => `<option value="${item.id}">${item.label} // ${item.symbol}</option>`).join('')}</select></label><button data-action="swap-units" aria-label="Swap units">⇄</button><label>TO<output id="conversion-output">${escapeHtml(this.conversionResult || '—')}</output><select id="unit-to">${categoryUnits.map((item, index) => `<option value="${item.id}" ${index === 1 ? 'selected' : ''}>${item.label} // ${item.symbol}</option>`).join('')}</select></label></div>
      <button class="primary" data-action="convert">CONVERT</button></div>
      <div class="quick-grid"><button data-action="conversion-demo" data-value="120|kmh|mps">120 km/h → m/s</button><button data-action="conversion-demo" data-value="250|kpa|bar">250 kPa → bar</button><button data-action="conversion-demo" data-value="1|ha|m2">1 ha → m²</button><button data-action="conversion-demo" data-value="4.7|ua|a">4.7 µA → A</button></div></section>`;
  }

  private renderStats(): string {
    const result = this.statsResult;
    const rows: [string, Decimal | number | undefined, string][] = result ? [
      ['COUNT', result.count, 'n'], ['SUM', result.sum, 'Σx'], ['MEAN', result.mean, 'x̄'], ['MEDIAN', result.median, 'x̃'],
      ['MIN', result.min, 'min'], ['MAX', result.max, 'max'], ['RANGE', result.range, 'R'], ['Q1', result.q1, 'Q₁'], ['Q3', result.q3, 'Q₃'], ['IQR', result.iqr, 'IQR'],
      ['SAMPLE VAR', result.sampleVariance, 's²'], ['POP VAR', result.populationVariance, 'σ²'], ['SAMPLE SD', result.sampleStdDev, 's'], ['POP SD', result.populationStdDev, 'σ']
    ] : [];
    return `<section class="workspace"><div class="section-head"><span class="pixel-icon">Σ</span><div><p>DATA CHANNEL</p><h1>Statistics bench</h1></div><span class="section-code">1-VAR</span></div>
      <div class="panel stats-input"><label for="dataset">DATASET // comma, space or newline separated</label><textarea id="dataset" placeholder="12, 14, 11, 9, 16, 18">4, 8, 15, 16, 23, 42</textarea><button class="primary" data-action="stats-run">ANALYSE DATA</button></div>
      <div class="readout-grid">${rows.length ? rows.map(([label, value, symbol]) => `<article><small>${label}</small><b>${value === undefined ? 'N/A' : escapeHtml(typeof value === 'number' ? value : concise(value))}</b><span>${symbol}</span></article>`).join('') : '<div class="empty-state">LOAD DATA // INSTRUMENT READY</div>'}</div>
      <p class="field-note">Sample variance uses n−1. Population variance uses n. Quartiles use the median-of-halves method.</p></section>`;
  }

  private renderTools(): string {
    return `<section class="workspace"><div class="section-head"><span class="pixel-icon">◇</span><div><p>SPECIALIST MODULES</p><h1>Tool bay</h1></div><span class="section-code">MOD-3</span></div>
      <div class="mode-tabs">${(['finance', 'programmer', 'solver'] as const).map((tab) => `<button data-action="tool-tab" data-value="${tab}" class="${this.toolTab === tab ? 'active' : ''}">${tab.toUpperCase()}</button>`).join('')}</div>
      ${this.toolTab === 'finance' ? this.renderFinance() : this.toolTab === 'programmer' ? this.renderProgrammer() : this.renderSolver()}
    </section>`;
  }

  private renderFinance(): string { return `<div class="panel tool-panel"><div class="form-grid"><label>FORMULA<select id="finance-formula"><option value="compound">Compound future value</option><option value="present">Present value</option><option value="loan">Loan repayment (monthly)</option><option value="simple">Simple interest earned</option><option value="change">Percentage change</option><option value="cagr">CAGR</option><option value="discount">Discounted price</option><option value="markup">Markup price</option><option value="margin">Gross margin %</option><option value="vat-add">Add VAT</option><option value="vat-remove">Remove VAT</option></select></label><label>VALUE A<input id="fin-a" value="10000" inputmode="decimal"/></label><label>VALUE B / RATE %<input id="fin-b" value="8" inputmode="decimal"/></label><label>TERM / VALUE C<input id="fin-c" value="5" inputmode="decimal"/></label><label>PERIODS / VAT RATE<input id="fin-d" value="${escapeHtml(this.state.settings.vatRate)}" inputmode="decimal"/></label></div><button class="primary" data-action="finance-run">COMPUTE FINANCE</button><output class="tool-result">${escapeHtml(this.financeResult || 'READY // choose formula and values')}</output><p class="field-note">Rates are entered as percentages. VAT is configurable; no tax rate is embedded in the maths engine.</p></div>`; }
  private renderProgrammer(): string {
    const result = this.programmerResult;
    return `<div class="panel tool-panel"><div class="form-grid"><label>INPUT<input id="prog-a" value="0xCAFE" spellcheck="false"/></label><label>INPUT BASE<select id="prog-base"><option value="10">DEC</option><option value="16">HEX</option><option value="2">BIN</option><option value="8">OCT</option></select></label><label>OPERATION<select id="prog-op"><option value="convert">CONVERT</option><option value="and">AND</option><option value="or">OR</option><option value="xor">XOR</option><option value="not">NOT</option><option value="shl">SHIFT LEFT</option><option value="shr">SHIFT RIGHT</option></select></label><label>SECOND VALUE<input id="prog-b" value="255"/></label></div><button class="primary" data-action="programmer-run">PROCESS INTEGER</button>${result ? `<div class="base-readouts"><article><small>HEX</small><b>${escapeHtml(result.hex)}</b></article><article><small>DEC</small><b>${escapeHtml(result.dec)}</b></article><article><small>OCT</small><b>${escapeHtml(result.oct)}</b></article><article><small>BIN</small><b>${escapeHtml(result.bin)}</b></article></div>` : '<output class="tool-result">256-BIT INTEGER CHANNEL READY</output>'}</div>`;
  }
  private renderSolver(): string { return `<div class="panel tool-panel"><label>EQUATION // linear or quadratic<input id="equation" value="x² - 5x + 6 = 0" spellcheck="false"/></label><button class="primary" data-action="solver-run">SOLVE DETERMINISTICALLY</button><output class="tool-result">${escapeHtml(this.solverResult || 'READY // ax² + bx + c = 0')}</output><p class="field-note">This is a bounded polynomial solver, not a general symbolic algebra system. Complex quadratic roots are supported.</p></div>`; }

  private renderConstants(): string { return `<section class="workspace"><div class="section-head"><span class="pixel-icon">π</span><div><p>REFERENCE BANK</p><h1>Scientific constants</h1></div><span class="section-code">CODATA 22</span></div><div class="constant-grid">${SCIENTIFIC_CONSTANTS.map((item) => `<article><span>${escapeHtml(item.symbol)}</span><div><small>${escapeHtml(item.name)}</small><b>${escapeHtml(item.value)}</b><em>${escapeHtml(item.unit)} ${item.exact ? '// EXACT' : '// STANDARD UNCERTAINTY APPLIES'}</em></div><button data-action="copy" data-value="${escapeHtml(item.value)}">COPY</button></article>`).join('')}</div><p class="field-note">SI defining constants are exact. Other values follow CODATA 2022; provenance is recorded in SOURCES.md.</p></section>`; }

  private renderHistory(): string { return `<section class="workspace"><div class="section-head"><span class="pixel-icon">▤</span><div><p>LOCAL RECORD</p><h1>Calculation history</h1></div><span class="section-code">${this.state.history.length}/500</span></div>
    <div class="memory-bank panel"><div><p>NAMED MEMORY BANK</p><span>${this.state.memories.length}/50 CELLS</span></div>${this.state.memories.length ? `<div class="memory-grid">${this.state.memories.map((item) => `<article><small>${escapeHtml(item.name)}</small><span>${escapeHtml(item.expression)}</span><b>${escapeHtml(item.result)}</b><div><button data-action="memory-recall" data-id="${item.id}">RECALL</button><button data-action="memory-rename" data-id="${item.id}">RENAME</button><button data-action="memory-delete" data-id="${item.id}">×</button></div></article>`).join('')}</div>` : '<div class="empty-state">STORE A RESULT FROM THE CALCULATOR</div>'}</div>
    <div class="history-actions"><button data-action="history-export">COPY TAPE</button><button data-action="history-clear" class="danger-text">CLEAR HISTORY</button></div><div class="history-list">${this.state.history.length ? this.state.history.map((item) => this.historyRow(item)).join('') : '<div class="empty-state">NO LOCAL CALCULATIONS RECORDED</div>'}</div></section>`; }
  private historyRow(item: HistoryItem): string { return `<article class="history-row ${item.favourite ? 'favourite' : ''}"><button class="history-main" data-action="history-restore" data-id="${item.id}"><small>${escapeHtml(item.mode.toUpperCase())} // ${new Date(item.timestamp).toLocaleString()}</small><span>${escapeHtml(item.expression)}</span><b>= ${escapeHtml(item.result)}</b></button><div><button data-action="history-favourite" data-id="${item.id}" aria-label="Favourite">${item.favourite ? '◆' : '◇'}</button><button data-action="copy" data-value="${escapeHtml(item.result)}" aria-label="Copy result">COPY</button><button data-action="history-delete" data-id="${item.id}" aria-label="Delete">×</button></div></article>`; }

  private renderAbout(): string {
    const s = this.state.settings;
    return `<section class="workspace"><div class="section-head"><span class="pixel-icon">A</span><div><p>SYSTEM PANEL</p><h1>About AFRICALC</h1></div><span class="section-code">V1.0.0</span></div>
      <div class="about-grid"><article class="panel manifesto"><div class="large-mark">A</div><h2>An African-built mathematical workstation for the web.</h2><p>Designed as a serious local-first instrument: expressive on the surface, deliberately boring where correctness matters.</p><dl><div><dt>ENGINE</dt><dd>Constrained AST evaluator</dd></div><div><dt>PRECISION</dt><dd>Exact rational + decimal${s.precision}</dd></div><div><dt>NETWORK</dt><dd>${this.networkOnline ? 'Available' : 'Offline // core available'}</dd></div><div><dt>PRIVACY</dt><dd>Your calculations belong to you</dd></div></dl></article>
      <article class="panel settings"><h2>INSTRUMENT SETTINGS</h2><label>THEME<select id="setting-theme">${(['midnight', 'phosphor', 'amber', 'daylight'] as Theme[]).map((theme) => `<option ${s.theme === theme ? 'selected' : ''}>${theme}</option>`).join('')}</select></label><label>ANGLE<select id="setting-angle">${['deg', 'rad', 'grad'].map((mode) => `<option ${s.angleMode === mode ? 'selected' : ''}>${mode}</option>`).join('')}</select></label><label>DISPLAY<select id="setting-display">${['smart', 'decimal', 'fraction', 'percent', 'scientific', 'engineering'].map((mode) => `<option ${s.displayMode === mode ? 'selected' : ''}>${mode}</option>`).join('')}</select></label><label>PRECISION<input id="setting-precision" type="number" min="6" max="50" value="${s.precision}"/></label><label>VAT RATE %<input id="setting-vat" value="${escapeHtml(s.vatRate)}"/></label><label class="switch"><input id="setting-haptic" type="checkbox" ${s.haptic ? 'checked' : ''}/> HAPTIC KEYS</label><label class="switch"><input id="setting-sound" type="checkbox" ${s.sound ? 'checked' : ''}/> KEY SOUND</label><label class="switch"><input id="setting-vars" type="checkbox" ${s.persistVariables ? 'checked' : ''}/> PERSIST VARIABLES</label></article></div>
      <div class="acknowledgements"><p>BUILT IN THE SPIRIT OF</p><span>Alan Turing</span><span>Ada Lovelace</span><span>Katherine Johnson</span><span>Claude Shannon</span><span>Ahmose</span><span>Sona geometry</span><span>African mathematical heritage</span></div>
      <p class="field-note">AFRICALC is not a certified safety instrument. Independently verify calculations used for safety-critical, medical, legal or financial decisions. No endorsement by acknowledged people or institutions is implied.</p></section>`;
  }

  private afterRender(): void {
    if (this.page === 'graph') requestAnimationFrame(() => this.drawGraph());
    if (this.page === 'calculator') {
      const input = document.querySelector<HTMLTextAreaElement>('#expression');
      input?.addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); this.calculate(); } else if (event.key === 'Escape') { event.preventDefault(); this.clear(); } });
      document.querySelector<HTMLInputElement>('#terminal-input')?.addEventListener('keydown', (event) => { if (event.key === 'Enter') this.runTerminal(); });
    }
  }

  private handleInput(event: Event): void {
    const element = event.target as HTMLInputElement | HTMLTextAreaElement;
    if (element.id === 'expression' || element.id === 'terminal-input') this.expression = element.value;
    if (element.dataset.graphExpression !== undefined) this.graphExpressions[Number(element.dataset.graphExpression)] = element.value;
  }

  private handleChange(event: Event): void {
    const element = event.target as HTMLInputElement | HTMLSelectElement;
    if (element.id === 'unit-category') { this.converterCategory = element.value; this.conversionResult = ''; this.render(); return; }
    if (element.dataset.graphVisible !== undefined) { this.graphVisible[Number(element.dataset.graphVisible)] = (element as HTMLInputElement).checked; this.drawGraph(); return; }
    if (element.id.startsWith('setting-')) {
      if (element.id === 'setting-theme') this.state.settings.theme = element.value as Theme;
      if (element.id === 'setting-angle') this.state.settings.angleMode = element.value as AppSettings['angleMode'];
      if (element.id === 'setting-display') this.state.settings.displayMode = element.value as AppSettings['displayMode'];
      if (element.id === 'setting-precision') this.state.settings.precision = Math.min(50, Math.max(6, Number(element.value)));
      if (element.id === 'setting-vat') this.state.settings.vatRate = element.value;
      if (element.id === 'setting-haptic') this.state.settings.haptic = (element as HTMLInputElement).checked;
      if (element.id === 'setting-sound') this.state.settings.sound = (element as HTMLInputElement).checked;
      if (element.id === 'setting-vars') this.state.settings.persistVariables = (element as HTMLInputElement).checked;
      this.applySettings(); this.persist(); this.render();
    }
  }

  private handleClick(event: Event): void {
    const target = (event.target as HTMLElement).closest<HTMLElement>('button,[data-key]'); if (!target) return;
    if (target.dataset.key !== undefined) { tactileFeedback(this.state.settings.sound, this.state.settings.haptic); this.keyAction(target.dataset.key); return; }
    const action = target.dataset.action; if (!action) return;
    const value = target.dataset.value || '';
    switch (action) {
      case 'theme': this.cycleTheme(); break;
      case 'calc-mode': this.calcMode = value as CalcMode; this.render(); break;
      case 'angle': this.cycleAngle(); break;
      case 'display': this.cycleDisplay(); break;
      case 'precision': this.state.settings.precision = this.state.settings.precision === 16 ? 34 : this.state.settings.precision === 34 ? 50 : 16; this.applySettings(); this.persist(); this.render(); break;
      case 'save-memory': this.saveMemory(); break;
      case 'terminal-run': this.runTerminal(); break;
      case 'demo': this.expression = value; this.runTerminal(); break;
      case 'copy-tape': void this.copy(this.tape.join('\n')); break;
      case 'clear-tape': this.tape = []; this.render(); break;
      case 'graph-draw': this.drawGraph(); break;
      case 'graph-reset': this.graphViewport = { xMin: -10, xMax: 10, yMin: -8, yMax: 8 }; this.drawGraph(); break;
      case 'graph-zoom-in': this.zoomGraph(0.7); break;
      case 'graph-zoom-out': this.zoomGraph(1.4); break;
      case 'convert': this.runConversion(); break;
      case 'swap-units': this.swapUnits(); break;
      case 'conversion-demo': this.runConversionDemo(value); break;
      case 'stats-run': this.runStats(); break;
      case 'tool-tab': this.toolTab = value as typeof this.toolTab; this.render(); break;
      case 'finance-run': this.runFinance(); break;
      case 'programmer-run': this.runProgrammer(); break;
      case 'solver-run': this.runSolver(); break;
      case 'copy': void this.copy(value); break;
      case 'history-restore': this.restoreHistory(target.dataset.id!); break;
      case 'history-favourite': this.updateHistory(target.dataset.id!, 'favourite'); break;
      case 'history-delete': this.updateHistory(target.dataset.id!, 'delete'); break;
      case 'history-clear': if (confirm('Clear all non-favourited calculation history?')) { this.state.history = this.state.history.filter((item) => item.favourite); this.persist(); this.render(); } break;
      case 'history-export': void this.copy(this.state.history.map((item) => `${item.expression}\n= ${item.result}`).join('\n\n')); break;
      case 'memory-recall': this.recallMemory(target.dataset.id!); break;
      case 'memory-rename': this.renameMemory(target.dataset.id!); break;
      case 'memory-delete': this.state.memories = this.state.memories.filter((item) => item.id !== target.dataset.id); this.persist(); this.render(); break;
    }
  }

  private keyAction(key: string): void {
    if (key === 'equals') this.calculate(); else if (key === 'clear') this.clear(); else if (key === 'delete') this.deleteCharacter();
    else if (key === 'reciprocal') this.wrapExpression('1/(', ')'); else if (key === 'toggle-sign') this.wrapExpression('-(', ')'); else if (key === 'shift') { this.calcMode = this.calcMode === 'scientific' ? 'engineering' : 'scientific'; this.render(); }
    else if (key === 'mc') { this.memoryValue = new Decimal(0); this.resultDetail = 'MEMORY CLEARED'; this.render(); }
    else if (key === 'mr') this.insert(this.memoryValue.toString());
    else if (key === 'mplus' || key === 'mminus') { if (this.engine.ans) this.memoryValue = key === 'mplus' ? this.memoryValue.add(this.engine.ans.decimal) : this.memoryValue.sub(this.engine.ans.decimal); this.resultDetail = `MEMORY // ${this.memoryValue.toString()}`; this.render(); }
    else this.insert(key);
  }

  private insert(text: string): void {
    const input = document.querySelector<HTMLTextAreaElement>('#expression') || document.querySelector<HTMLInputElement>('#terminal-input');
    if (!input) { this.expression += text; this.render(); return; }
    const start = input.selectionStart ?? input.value.length; const end = input.selectionEnd ?? start;
    this.expression = `${input.value.slice(0, start)}${text}${input.value.slice(end)}`;
    input.value = this.expression; const cursor = start + text.length; input.setSelectionRange(cursor, cursor); input.focus();
  }

  private wrapExpression(before: string, after: string): void { this.expression = `${before}${this.expression || 'ans'}${after}`; this.render(); }
  private deleteCharacter(): void {
    const input = document.querySelector<HTMLTextAreaElement>('#expression');
    if (!input) return;
    const start = input.selectionStart; const end = input.selectionEnd;
    if (start !== end) this.expression = input.value.slice(0, start) + input.value.slice(end); else if (start > 0) this.expression = input.value.slice(0, start - 1) + input.value.slice(end);
    this.render(); requestAnimationFrame(() => { const next = document.querySelector<HTMLTextAreaElement>('#expression'); next?.focus(); const cursor = Math.max(0, start - (start === end ? 1 : 0)); next?.setSelectionRange(cursor, cursor); });
  }
  private clear(): void { this.expression = ''; this.result = '0'; this.resultDetail = 'READY // ENTER EXPRESSION'; this.error = false; this.render(); }

  private calculate(): void {
    const input = document.querySelector<HTMLTextAreaElement>('#expression'); if (input) this.expression = input.value;
    if (!this.expression.trim()) return;
    try {
      const conversion = parseConversionCommand(this.expression);
      if (conversion) {
        this.result = `${concise(conversion.result, this.state.settings.precision)} ${conversion.to.symbol}`;
        this.resultDetail = `${conversion.value.toString()} ${conversion.from.symbol} // CONVERTED`;
      } else {
        const vat = /^vat\s+on\s+(.+)$/i.exec(this.expression);
        if (vat) {
          const base = this.engine.evaluate(vat[1]!); const amount = finance.vatAmount(base.value.decimal, this.state.settings.vatRate);
          this.result = concise(amount); this.resultDetail = `VAT @ ${this.state.settings.vatRate}% // CONFIGURABLE`;
        } else if (/^mean\(/i.test(this.expression)) {
          const data = this.expression.replace(/^mean\(|\)$/gi, ''); this.result = concise(statistics(parseDataset(data)).mean); this.resultDetail = 'STATISTICS // ARITHMETIC MEAN';
        } else {
          this.engine.settings = { angleMode: this.state.settings.angleMode, precision: this.state.settings.precision, displayMode: this.state.settings.displayMode };
          const outcome = this.engine.evaluate(this.expression);
          this.result = this.state.settings.grouping ? grouped(outcome.formatted) : outcome.formatted;
          this.resultDetail = outcome.assignment ? `VARIABLE ${outcome.assignment.toUpperCase()} STORED` : outcome.exact && outcome.exact !== outcome.formatted ? `EXACT // ${outcome.exact}` : 'CALCULATION VERIFIED';
        }
      }
      this.error = false;
      this.tape.push(`${this.expression}\n= ${this.result}`);
      this.state.history = addHistory(this.state.history, { expression: this.expression, result: this.result, mode: this.calcMode, ...(this.resultDetail.startsWith('EXACT // ') ? { exact: this.resultDetail.slice(9) } : {}) });
      this.persist();
    } catch (cause) { this.showError(cause); }
    this.render();
  }

  private showError(cause: unknown): void {
    const error = cause instanceof CalcError ? cause : new CalcError('DOMAIN', 'Calculation could not be completed');
    this.result = `ERROR // ${error.code.replace('_', ' ')}`; this.resultDetail = error.message.toUpperCase(); this.error = true;
  }

  private runTerminal(): void { const input = document.querySelector<HTMLInputElement>('#terminal-input'); if (input) this.expression = input.value; this.calculate(); }
  private saveMemory(): void {
    if (this.result === '0' || this.error) return;
    const memory: MemoryItem = { id: newId(), name: `M${this.state.memories.length + 1}`, expression: this.expression, result: this.result };
    this.state.memories = [memory, ...this.state.memories].slice(0, 50); this.resultDetail = `${memory.name} // RESULT STORED`; this.persist(); this.render();
  }

  private drawGraph(): void {
    const canvas = document.querySelector<HTMLCanvasElement>('#graph-canvas'); if (!canvas) return;
    const bounds = canvas.parentElement!.getBoundingClientRect(); const viewport: Viewport = { ...this.graphViewport, width: Math.max(280, bounds.width), height: Math.max(300, Math.min(560, innerHeight * 0.58)) };
    const series: GraphSeries[] = this.graphExpressions.map((expression, index) => {
      try { return { colour: graphColours[index]!, visible: this.graphVisible[index]!, points: expression.trim() ? sampleGraph(compileGraphExpression(expression), viewport, 'rad') : [] }; }
      catch { return { colour: graphColours[index]!, visible: false, points: [] }; }
    });
    renderGraph(canvas, viewport, series);
    this.bindGraphPointer(canvas, viewport, series);
  }

  private bindGraphPointer(canvas: HTMLCanvasElement, viewport: Viewport, series: GraphSeries[]): void {
    let drag: { x: number; y: number; viewport: { xMin: number; xMax: number; yMin: number; yMax: number } } | undefined;
    canvas.onpointerdown = (event) => { canvas.setPointerCapture(event.pointerId); drag = { x: event.clientX, y: event.clientY, viewport: { ...this.graphViewport } }; };
    canvas.onpointermove = (event) => {
      const rect = canvas.getBoundingClientRect(); const px = event.clientX - rect.left; const py = event.clientY - rect.top;
      if (drag) {
        const dx = (event.clientX - drag.x) / viewport.width * (drag.viewport.xMax - drag.viewport.xMin);
        const dy = (event.clientY - drag.y) / viewport.height * (drag.viewport.yMax - drag.viewport.yMin);
        this.graphViewport = { xMin: drag.viewport.xMin - dx, xMax: drag.viewport.xMax - dx, yMin: drag.viewport.yMin + dy, yMax: drag.viewport.yMax + dy }; this.drawGraph(); return;
      }
      const x = viewport.xMin + px / viewport.width * (viewport.xMax - viewport.xMin);
      const first = series.find((item) => item.visible && item.points.length)?.points.reduce((best, point) => Math.abs(point.x - x) < Math.abs(best.x - x) ? point : best);
      this.graphCursor = first && Number.isFinite(first.y) ? `x ${x.toPrecision(6)} // y ${first.y.toPrecision(6)}` : `x ${x.toPrecision(6)}`;
      const output = document.querySelector('#graph-cursor'); if (output) output.textContent = this.graphCursor;
      renderGraph(canvas, viewport, series, { x: px, y: py });
    };
    canvas.onpointerup = () => { drag = undefined; };
    canvas.onpointercancel = () => { drag = undefined; };
    canvas.onwheel = (event) => { event.preventDefault(); this.zoomGraph(event.deltaY > 0 ? 1.15 : 0.87); };
  }
  private zoomGraph(factor: number): void { const v = this.graphViewport; const cx = (v.xMin + v.xMax) / 2; const cy = (v.yMin + v.yMax) / 2; const hx = (v.xMax - v.xMin) / 2 * factor; const hy = (v.yMax - v.yMin) / 2 * factor; this.graphViewport = { xMin: cx - hx, xMax: cx + hx, yMin: cy - hy, yMax: cy + hy }; this.drawGraph(); }

  private runConversion(): void {
    try {
      const value = document.querySelector<HTMLInputElement>('#convert-value')!.value;
      const from = document.querySelector<HTMLSelectElement>('#unit-from')!.value; const to = document.querySelector<HTMLSelectElement>('#unit-to')!.value;
      const target = UNITS.find((item) => item.id === to)!; this.conversionResult = `${concise(convert(value, from, to), this.state.settings.precision)} ${target.symbol}`;
      const output = document.querySelector('#conversion-output'); if (output) output.textContent = this.conversionResult;
    } catch (cause) { this.conversionResult = cause instanceof Error ? cause.message : 'Conversion error'; this.render(); }
  }
  private swapUnits(): void { const from = document.querySelector<HTMLSelectElement>('#unit-from')!; const to = document.querySelector<HTMLSelectElement>('#unit-to')!; [from.value, to.value] = [to.value, from.value]; this.runConversion(); }
  private runConversionDemo(value: string): void {
    const [amount, from, to] = value.split('|'); const category = UNITS.find((item) => item.id === from)?.category || 'Speed';
    this.converterCategory = category;
    this.conversionResult = `${concise(convert(amount!, from!, to!), this.state.settings.precision)} ${UNITS.find((item) => item.id === to)!.symbol}`;
    this.render();
  }
  private runStats(): void { try { this.statsResult = statistics(parseDataset(document.querySelector<HTMLTextAreaElement>('#dataset')!.value)); } catch (cause) { alert(cause instanceof Error ? cause.message : 'Invalid dataset'); } this.render(); }

  private runFinance(): void {
    try {
      const formula = document.querySelector<HTMLSelectElement>('#finance-formula')!.value;
      const a = document.querySelector<HTMLInputElement>('#fin-a')!.value; const b = document.querySelector<HTMLInputElement>('#fin-b')!.value; const c = document.querySelector<HTMLInputElement>('#fin-c')!.value; const d = document.querySelector<HTMLInputElement>('#fin-d')!.value;
      const value = formula === 'compound' ? finance.compoundFutureValue(a, b, c, d) : formula === 'present' ? finance.presentValue(a, b, c, d) : formula === 'loan' ? finance.loanPayment(a, b, c) : formula === 'simple' ? finance.simpleInterest(a, b, c) : formula === 'change' ? finance.percentChange(a, b) : formula === 'cagr' ? finance.cagr(a, b, c) : formula === 'discount' ? finance.discount(a, b) : formula === 'markup' ? finance.markupPrice(a, b) : formula === 'margin' ? finance.marginPercent(a, b) : formula === 'vat-add' ? finance.addVat(a, d) : finance.removeVat(a, d);
      this.financeResult = concise(value, this.state.settings.precision);
    } catch (cause) { this.financeResult = `ERROR // ${cause instanceof Error ? cause.message : 'invalid input'}`; } this.render();
  }
  private runProgrammer(): void { try { const base = Number(document.querySelector<HTMLSelectElement>('#prog-base')!.value) as IntegerBase; const a = parseInteger(document.querySelector<HTMLInputElement>('#prog-a')!.value, base); const op = document.querySelector<HTMLSelectElement>('#prog-op')!.value; const b = parseInteger(document.querySelector<HTMLInputElement>('#prog-b')!.value, base); this.programmerResult = formatInteger(op === 'convert' ? a : bitOperation(op as Exclude<typeof op, 'convert'> & ('and' | 'or' | 'xor' | 'not' | 'shl' | 'shr'), a, b)); } catch (cause) { alert(cause instanceof Error ? cause.message : 'Invalid integer'); } this.render(); }
  private runSolver(): void { try { const solution = solveEquation(document.querySelector<HTMLInputElement>('#equation')!.value); this.solverResult = `${solution.kind.toUpperCase()} // ${solution.roots.map((root, index) => `x${index + 1} = ${formatComplex(root)}`).join(' · ')}`; } catch (cause) { this.solverResult = `ERROR // ${cause instanceof Error ? cause.message : 'invalid equation'}`; } this.render(); }

  private restoreHistory(id: string): void { const item = this.state.history.find((entry) => entry.id === id); if (!item) return; this.expression = item.expression; location.hash = 'calculator'; this.page = 'calculator'; this.render(); requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>('#expression')?.focus()); }
  private updateHistory(id: string, action: 'favourite' | 'delete'): void { this.state.history = action === 'delete' ? this.state.history.filter((item) => item.id !== id) : this.state.history.map((item) => item.id === id ? { ...item, favourite: !item.favourite } : item); this.persist(); this.render(); }
  private recallMemory(id: string): void { const memory = this.state.memories.find((item) => item.id === id); if (!memory) return; this.expression = memory.expression; location.hash = 'calculator'; this.page = 'calculator'; this.render(); }
  private renameMemory(id: string): void { const memory = this.state.memories.find((item) => item.id === id); if (!memory) return; const name = prompt('Memory name', memory.name)?.trim(); if (!name) return; memory.name = name.slice(0, 32); this.persist(); this.render(); }
  private async copy(value: string): Promise<void> { try { await navigator.clipboard.writeText(value); } catch { /* clipboard permission may be unavailable */ } }
  private cycleTheme(): void { const themes: Theme[] = ['midnight', 'phosphor', 'amber', 'daylight']; this.state.settings.theme = themes[(themes.indexOf(this.state.settings.theme) + 1) % themes.length]!; this.applySettings(); this.persist(); this.render(); }
  private cycleAngle(): void { const modes: AppSettings['angleMode'][] = ['deg', 'rad', 'grad']; this.state.settings.angleMode = modes[(modes.indexOf(this.state.settings.angleMode) + 1) % modes.length]!; this.applySettings(); this.persist(); this.render(); }
  private cycleDisplay(): void { const modes: AppSettings['displayMode'][] = ['smart', 'decimal', 'fraction', 'percent', 'scientific', 'engineering']; this.state.settings.displayMode = modes[(modes.indexOf(this.state.settings.displayMode) + 1) % modes.length]!; this.applySettings(); this.persist(); this.render(); }
  private applySettings(): void { document.documentElement.dataset.theme = this.state.settings.theme; this.engine.settings = { angleMode: this.state.settings.angleMode, precision: this.state.settings.precision, displayMode: this.state.settings.displayMode }; document.querySelector('meta[name="theme-color"]')?.setAttribute('content', this.state.settings.theme === 'daylight' ? '#e7e1cf' : '#071312'); }
  private persist(): void { this.state.variables = this.state.settings.persistVariables ? Object.fromEntries([...this.engine.variables].map(([name, scalar]) => [name, scalar.rational?.toString() || scalar.decimal.toString()])) : {}; saveState(this.state); }
  private maybeBoot(): void {
    if (this.state.settings.bootSeen || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const boot = document.createElement('div'); boot.className = 'boot-screen'; boot.innerHTML = '<div><b>AFRICALC COMPUTATION SYSTEM</b><span>MEMORY CHECK ........ OK</span><span>MATH CORE ........... OK</span><span>UNIT TABLE .......... OK</span><span>DISPLAY ............. OK</span><strong>READY.</strong></div>'; document.body.append(boot);
    this.state.settings.bootSeen = true; this.persist(); setTimeout(() => boot.remove(), 850);
  }
}

const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('Application mount point missing');
new AfricalcApp(root);

if ('serviceWorker' in navigator && import.meta.env.PROD) window.addEventListener('load', () => void navigator.serviceWorker.register('/sw.js'));
