// Dynamic Choropleth Maps, by turboperl, 2003 to 2005.
// A port to JavaScript of the classes in his Java applet (dcmaps.jar, August 2005):
// Slider, SliderEW, Parser, and the data, map and legend parts of DCmaps.
// Names, integer arithmetic and drawing order follow his, so the map comes out the same.
(function (root) {
  'use strict';
  const int = Math.trunc;

  // ---- numbers with commas, two decimals, more when the number is tiny
  function scommify(s) { return s.length <= 3 ? s : scommify(s.slice(0, -3)) + ',' + s.slice(-3); }
  function commify(x) {
    let sgn = '', f, l, k, fString = '';
    if (x < 0) { sgn = '-'; x = -x; }
    l = int(x);
    f = x - l;
    for (k = 100; k <= 1000000 && int(k * f + 0.5) === 0; k *= 10) fString = k > 100 ? fString + '0' : '00';
    if (k === 100 && int(k * f + 0.5) >= 100) ++l;
    fString += String(int(k * f + 0.5) % k);
    if (fString.length === 1) fString = '0' + fString;
    return f < 5e-7 ? sgn + scommify(String(l)) : sgn + scommify(String(l)) + '.' + fString;
  }

  // ---- the slider: three stretches, r3 low, r4 middle, r5 high
  class Slider {
    constructor(x, width) {
      this.r = {x, width};
      const w = int(width / 3);
      this.r3 = {x, width: w};
      this.r4 = {x: x + w, width: w};
      this.r5 = {x: x + 2 * w, width: w};
      this.p33 = 33; this.p66 = 67; this.q = new Array(101).fill(0);
      this.action = 0; this.now = 0; this.enabled = true;
    }
    // slack is 3 pixels in his; a finger needs more
    setFocus(x, slack = 3) {
      if (x == null) { this.action = 0; return; }
      this.now = x;
      const a = Math.abs(x - this.r4.x), b = Math.abs(x - this.r5.x);
      if (a < slack && (a <= b || b >= slack) && !(a === b && x > this.r5.x)) this.action = 1;
      else if (b < slack) this.action = 2;
      else if (this.r4.x + Math.min(5, slack + 2) < x && x < this.r5.x - Math.min(5, slack + 2)) this.action = 3;
    }
    move(x) { if (this.action === 1) this.moveSlider33(x); else if (this.action === 2) this.moveSlider66(x); else if (this.action === 3) this.moveSliderRect4(x); }
    percents() {
      this.p33 = int(100 * this.r3.width / (this.r3.width + this.r4.width + this.r5.width));
      const rest = this.r4.width + this.r5.width;
      this.p66 = this.p33 + (rest ? int((100 - this.p33) * this.r4.width / rest) : 0);
    }
    moveSlider33(x) {
      const n = Math.max(this.r3.x, Math.min(this.r5.x, this.r4.x + x - this.now));
      this.now = n; this.r4.x = n;
      this.r4.width = this.r5.x - this.r4.x;
      this.r3.width = this.r4.x - this.r3.x;
      this.percents();
    }
    moveSlider66(x) {
      const rhs = this.r.x + this.r.width, n = Math.max(this.r4.x, Math.min(rhs, this.r5.x + x - this.now));
      this.now = n; this.r5.x = n;
      this.r5.width = rhs - this.r5.x;
      this.r4.width = this.r5.x - this.r4.x;
      this.percents();
    }
    moveSliderRect4(x) {
      const rhs = this.r.x + this.r.width;
      let n = this.r4.x + x - this.now;
      if (n < this.r3.x) n = this.r3.x; else if (n + this.r4.width > rhs) n = rhs - this.r4.width;
      this.now = x; this.r4.x = n;
      this.r3.width = this.r4.x - this.r3.x;
      this.r5.x = this.r4.x + this.r4.width;
      this.r5.width = rhs - this.r5.x;
      this.percents();
    }
    reset(pLow, pMid) {
      this.p33 = pLow; this.p66 = pLow + pMid;
      this.r3.width = int(this.p33 * this.r.width / 100);
      this.r4.width = int(this.p66 * this.r.width / 100) - this.r3.width;
      this.r5.width = this.r.width - this.r3.width - this.r4.width;
      this.r4.x = this.r3.x + this.r3.width;
      this.r5.x = this.r4.x + this.r4.width;
    }
    // where things are along the bar, 0 to 1, low end first
    get cut33() { return (this.r4.x - this.r.x) / this.r.width; }
    get cut66() { return (this.r5.x - this.r.x) / this.r.width; }
    toBar(frac) { return this.r.x + frac * this.r.width; }
    // one keyboard step: which = 1, 2 or 3
    nudge(which, by) { this.now = 0; this.action = which; this.move(by); this.action = 0; }
  }

  // ---- the upright one: r5, the high end, is on top
  class SliderEW extends Slider {
    constructor(y, height) {
      super(0, 0);
      const h = int(height / 3);
      this.r = {y, height};
      this.r5 = {y, height: h};
      this.r4 = {y: y + h, height: h};
      this.r3 = {y: y + 2 * h, height: h};
    }
    setFocus(y, slack = 3) {
      if (y == null) { this.action = 0; return; }
      this.now = y;
      const a = Math.abs(y - this.r3.y), b = Math.abs(y - this.r4.y);
      if (a < slack && (a <= b || b >= slack) && !(a === b && y < this.r4.y)) this.action = 1;
      else if (b < slack) this.action = 2;
      else if (this.r4.y + Math.min(5, slack + 2) < y && y < this.r3.y - Math.min(5, slack + 2)) this.action = 3;
    }
    percents() {
      this.p33 = int(100 * this.r3.height / this.r.height);
      const rest = this.r4.height + this.r5.height;
      this.p66 = this.p33 + (rest ? int((100 - this.p33) * this.r4.height / rest) : 0);
    }
    moveSlider33(y) {
      const n = Math.max(this.r4.y, Math.min(this.r.y + this.r.height, this.r3.y + y - this.now));
      this.now = n; this.r3.y = n;
      this.r4.height = this.r3.y - this.r4.y;
      this.r3.height = this.r.y + this.r.height - this.r3.y;
      this.percents();
    }
    moveSlider66(y) {
      const n = Math.max(this.r.y, Math.min(this.r3.y, this.r4.y + y - this.now));
      this.now = n; this.r4.y = n;
      this.r5.height = this.r4.y - this.r.y;
      this.r4.height = this.r3.y - this.r4.y;
      this.percents();
    }
    moveSliderRect4(y) {
      let n = this.r4.y + y - this.now;
      if (n < this.r.y) n = this.r.y; else if (n + this.r4.height > this.r.y + this.r.height) n = this.r.y + this.r.height - this.r4.height;
      this.now = y; this.r4.y = n;
      this.r3.y = this.r4.y + this.r4.height;
      this.r3.height = this.r.y + this.r.height - this.r3.y;
      this.r5.height = this.r4.y - this.r.y;
      this.percents();
    }
    get cut33() { return (this.r.y + this.r.height - this.r3.y) / this.r.height; }
    get cut66() { return (this.r.y + this.r.height - this.r4.y) / this.r.height; }
    toBar(frac) { return this.r.y + this.r.height * (1 - frac); }
    nudge(which, by) { super.nudge(which, -by); }
  }

  // ---- the Analyzer's parser, table for table
  const PLUS = 0, MINUS = 1, TIMES = 2, DIVIDE = 3, EXP = 4, OPAREN = 5, CPAREN = 6, NUM = 7, FUNC = 8, EOLN = 9, BAD = 10, LT = 16, LTE = 17, EQ = 18, NE = 19, GTE = 20, GT = 21;
  const WANT_VALUE = [0, 9, 12, 13, 14, 15, 16, 20];
  const REDUCE = {2: 3, 3: 6, 4: 8, 6: 10, 7: 13, 8: 12, 10: 15, 17: 9, 21: 1, 22: 2, 23: 4, 24: 5, 25: 7, 26: 11, 27: 14, 29: 16};
  class Parser {
    constructor(s) { this.s = s.toLowerCase().trim(); this.error = false; }
    isfunc(name) {
      if (!this.s.startsWith(name, this.input)) return false;
      this.cur.functionName = name; this.input += name.length;
      return true;
    }
    nexttoken() {
      const s = this.s;
      while (this.input < s.length && s[this.input] === ' ') ++this.input;
      if (this.input === s.length) return EOLN;
      const c = s[this.input];
      if (/[0-9.]/.test(c)) {
        const m = /^\d*\.?\d*/.exec(s.slice(this.input))[0];
        this.input += m.length;
        if (m === '.') return BAD;
        this.cur.value = Number(m);
        return NUM;
      }
      if (c === 'x' || c === 'y' || c === 'z') { this.cur.value = this[c]; ++this.input; return NUM; }
      if (/[a-z]/.test(c)) return ['abs', 'ceil', 'exp', 'floor', 'i', 'log', 'sqrt'].some(f => this.isfunc(f)) ? FUNC : BAD;
      ++this.input;
      const eq = s[this.input] === '=';
      switch (c) {
        case '+': return PLUS; case '-': return MINUS; case '*': return TIMES; case '/': return DIVIDE;
        case '^': return EXP; case '(': return OPAREN; case ')': return CPAREN; case '=': return EQ; case '!': return NE;
        case '<': if (eq) { ++this.input; return LTE; } return LT;
        case '>': if (eq) { ++this.input; return GTE; } return GT;
      }
      return BAD;
    }
    push(t) { this.stack.push({state: t.state, value: t.value, functionName: t.functionName, tokentype: this.tokentype}); }
    gotostate(p) {
      const s = this.stack[this.stack.length - 1].state;
      if (p <= 3) return {0: 1, 9: 19, 20: 28}[s] ?? 30;
      if (p <= 6) return {0: 2, 9: 2, 20: 2, 12: 21, 13: 22}[s] ?? 30;
      if (p <= 8) return {0: 3, 9: 3, 12: 3, 13: 3, 20: 3, 14: 23, 15: 24, 16: 25}[s] ?? 30;
      if (p <= 10) return WANT_VALUE.includes(s) ? 4 : 30;
      if (p <= 12) return WANT_VALUE.includes(s) ? 6 : s === 5 ? 17 : 30;
      return WANT_VALUE.includes(s) || s === 5 ? 8 : 30;
    }
    shift(state) { this.cur.state = state; this.push(this.cur); this.tokentype = this.nexttoken(); }
    reduce(n) {
      const pop = () => this.stack.pop();
      let a, b, op;
      const both = f => { this.cur.value = a.value == null || b.value == null ? null : f(b.value, a.value); };
      switch (n) {
        case 1: a = pop(); pop(); b = pop(); both((l, r) => r + l); break;
        case 2: a = pop(); pop(); b = pop(); both((l, r) => l - r); break;
        case 4: a = pop(); pop(); b = pop(); both((l, r) => r * l); break;
        case 5: a = pop(); pop(); b = pop(); both((l, r) => r === 0 ? null : l / r); break;
        case 7:
          a = pop(); op = pop().tokentype; b = pop();
          both((l, r) => {
            if (op === EXP) return Math.pow(l, r);
            const ok = op === LT ? l < r : op === LTE ? l <= r : op === EQ ? l === r : op === NE ? l !== r : op === GTE ? l >= r : l > r;
            return ok ? l : null;
          });
          break;
        case 9: a = pop(); pop(); this.cur.value = a.value == null ? null : -a.value; break;
        case 14: pop(); this.cur = pop(); pop(); break;
        case 16: {
          pop(); this.cur = pop(); pop();
          const f = pop().functionName, v = this.cur.value;
          if (v != null) this.cur.value = f === 'i' ? (v > 0 ? 1 : 0) : Math[f](v);
          break;
        }
        case 3: case 6: case 8: case 10: case 12: case 15: this.cur = pop(); break;
      }
      this.cur.state = this.gotostate(n);
      this.push(this.cur);
    }
    getValue(x, y, z) {
      Object.assign(this, {x, y, z, stack: [], cur: {}, input: 0, error: false});
      this.push({state: 0, value: 0});
      this.tokentype = this.nexttoken();
      for (;;) {
        const s = this.stack[this.stack.length - 1].state, t = this.tokentype;
        if (WANT_VALUE.includes(s) || s === 5) {
          if (t === NUM) this.shift(10); else if (t === FUNC) this.shift(11);
          else if (t === MINUS && s !== 5) this.shift(5); else if (t === OPAREN) this.shift(9);
          else { this.error = true; return null; }
        } else if (s === 1 || s === 19 || s === 28) {
          if (s === 1 && t === EOLN) return this.stack.pop().value ?? null;
          if (t === PLUS) this.shift(12); else if (t === MINUS) this.shift(13);
          else if (s !== 1 && t === CPAREN) this.shift(s === 19 ? 27 : 29);
          else { this.error = true; return null; }
        } else if ((s === 2 || s === 21 || s === 22) && (t === TIMES || t === DIVIDE)) this.shift(t === TIMES ? 14 : 15);
        else if (s === 4 && (t === EXP || (t & 16) !== 0)) this.shift(16);
        else if (s === 11 && t === OPAREN) this.shift(20);
        else if (REDUCE[s]) this.reduce(REDUCE[s]);
        else { this.error = true; return null; }
      }
    }
  }

  // ---- the outlines: each point is two numbers in base 32
  function getPolygon(s) {
    const pts = s.split(';').filter(Boolean);
    const p = {x: new Int32Array(pts.length), y: new Int32Array(pts.length), n: pts.length};
    pts.forEach((t, i) => { p.x[i] = parseInt(t.slice(0, 2), 32); p.y[i] = parseInt(t.slice(2), 32); });
    p.x0 = p.x.slice(); p.y0 = p.y.slice();
    return p;
  }
  // Java's Hashtable hands its keys back in an order of its own, and his map is painted in that order.
  function hashtableOrder(keys) {
    let cap = 11, table = Array.from({length: cap}, () => []), count = 0;
    for (const k of keys) {
      if (table[k % cap].includes(k)) continue;
      if (count >= int(cap * 0.75)) {
        const next = cap * 2 + 1, t = Array.from({length: next}, () => []);
        for (let i = cap - 1; i >= 0; i--) for (const old of table[i]) t[old % next].unshift(old);
        cap = next; table = t;
      }
      table[k % cap].unshift(k); ++count;
    }
    return table.reverse().flat();
  }
  function readShapes(text, named) {
    const map = new Map();
    for (const line of text.split(/\r?\n/)) {
      if (!line) continue;
      const part = line.split(':');
      const o = {fips: Number(part[0]), polygons: part[part.length - 1].split('\t').filter(Boolean).map(getPolygon)};
      if (named) { o.id = part[1].replace('~', ' County, '); o.x = o.y = o.z = null; o.color = 'N'; }
      map.set(o.fips, o);
    }
    return hashtableOrder([...map.keys()]).map(k => map.get(k));
  }
  function readTopics(text) {
    const topics = [], byTitle = new Map();
    let topic;
    for (const line of text.split(/\r?\n/)) {
      if (!line) continue;
      if (line[0] === '+') { topic = {name: line.slice(1), items: []}; topics.push(topic); continue; }
      const [title, file] = line.split('\t'), ds = {title, file, topic: topic.name};
      topic.items.push(ds); byTitle.set(title, ds);
    }
    return {topics, byTitle};
  }

  class Model {
    constructor(countyText, stateText) {
      this.counties = readShapes(countyText, true);
      this.states = readShapes(stateText, false);
      this.byFips = new Map(this.counties.map(c => [c.fips, c]));
      this.sliderX = new Slider(242, 525);
      this.sliderY = new SliderEW(107, 444);
      this.sliderZ = new Slider(242, 525);
      this.checkedX = this.checkedY = false;
      this.colors = {L: '#00ffff', M: '#ffff00', H: '#ff0000'};
      this.noData = {x: 'No data', y: 'No data', z: 'No data'};
    }
    // axis is 'x', 'y' or 'z'; rows are the lines of one of his data files
    load(axis, rows) {
      const slider = this['slider' + axis.toUpperCase()], values = [];
      for (const c of this.counties) c[axis] = null;
      if (axis === 'z') this.colors = {L: '#00ffff', M: '#ffff00', H: '#ff0000'};
      this.noData[axis] = 'No data';
      slider.enabled = rows.length > 0;
      for (const row of rows) {
        if (!row) continue;
        const f = row.split('\t').filter(Boolean);
        if (row[0] === '$') {
          if (f[0] === '$nodata') this.noData[axis] = f[1];
          if (f[0] === '$color' && axis === 'z') this.colors = {L: css(f[1]), M: css(f[2]), H: css(f[3])};
          if (f[0] === '$percents' && axis === 'z') slider.reset(Number(f[1]), Number(f[2]));
          continue;
        }
        const county = /^\d+$/.test(f[0]) && this.byFips.get(Number(f[0]));
        if (!county || f[1] === '.' || f[1] === undefined) continue;
        county[axis] = Number(f[1]);
        values.push(county[axis]);
      }
      if (!values.length) { slider.enabled = false; return; }
      values.sort((a, b) => a - b);
      for (let i = 0; i <= 99; ++i) slider.q[i] = values[int(i * values.length / 100)];
      slider.q[100] = values[values.length - 1];
    }
    colorCounties() {
      const {sliderX: X, sliderY: Y, sliderZ: Z} = this;
      for (const c of this.counties) {
        let k = null;
        if (this.checkedX) k = c.x == null ? 'N' : c.x < X.q[X.p33] || c.x > X.q[X.p66] ? 'E' : null;
        if (this.checkedY && k !== 'N') { if (c.y == null) k = 'N'; else if (c.y < Y.q[Y.p33] || c.y > Y.q[Y.p66]) k = 'E'; }
        if (c.z == null || k === 'N') k = 'N';
        else if (k !== 'E') k = c.z <= Z.q[Z.p33] ? 'L' : c.z <= Z.q[Z.p66] ? 'M' : 'H';
        c.color = k;
      }
    }
    // rows: high, middle, low, black; columns: how many counties, then the sums of X, Y and Z
    legend() {
      const a = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
      for (const c of this.counties) {
        const row = a[{H: 0, M: 1, L: 2, N: 3, E: 3}[c.color]];
        ++row[0]; row[1] += c.x ?? 0; row[2] += c.y ?? 0; row[3] += c.z ?? 0;
      }
      return a;
    }
    zoom(f, x, y) {
      for (const o of [...this.states, ...this.counties]) for (const p of o.polygons) {
        for (let j = 0; j < p.n; ++j) { p.x[j] = x + int(f * (p.x0[j] - x)); p.y[j] = y + int(f * (p.y0[j] - y)); }
      }
    }
    idCounty(x, y) { return this.counties.find(c => c.polygons.some(p => inside(p, x, y))) || null; }
    // counties whose number is the one at a slider mark
    atMark(axis, value) { return this.counties.filter(c => c[axis] != null && Math.abs(c[axis] - value) <= 1e-10); }
    transform(text) {
      const cut = text.indexOf('=');
      if (cut === -1) throw new Error("Parser error: Transformation is missing '='");
      const axis = text.slice(0, cut).trim().toLowerCase()[0], parser = new Parser(text.slice(cut + 1)), rows = [];
      if (!'xyz'.includes(axis || '?')) throw new Error('Parser error: start with X =, Y = or Z =');
      for (const c of this.counties) {
        const d = parser.getValue(c.x, c.y, c.z);
        if (parser.error) throw new Error('Parser error');
        if (d != null && Number.isFinite(d)) rows.push(c.fips + '\t' + d);
      }
      if (!rows.length) throw new Error('No county has a number for that');
      return {axis, rows};
    }
  }
  const css = s => '#' + parseInt(s, 16).toString(16).padStart(6, '0');
  function inside(p, x, y) {
    let hit = false;
    for (let i = 0, j = p.n - 1; i < p.n; j = i++) {
      if ((p.y[i] > y) !== (p.y[j] > y) && x < (p.x[j] - p.x[i]) * (y - p.y[i]) / (p.y[j] - p.y[i]) + p.x[i]) hit = !hit;
    }
    return hit;
  }

  const api = {Slider, SliderEW, Parser, Model, commify, readTopics, fZoom: [1, 1, 1.05, 1.1, 1.15, 1.2, 1.3, 1.4, 1.5, 1.7, 2, 2.4, 2.9, 4]};
  if (typeof module !== 'undefined') module.exports = api; else root.DCmaps = api;
})(this);
