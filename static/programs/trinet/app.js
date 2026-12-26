/* TRI.NET's window: menus, toolbar, query builder, table, right-click menu, undo, save, map and exports.
   Follows the Windows program step by step. engine.js holds its rules, worker.js its data, map.js its map page. */
(function () {
	'use strict';
	var $ = function (id) { return document.getElementById(id); }, el = TRIMAP.el, G = TRI.G;
	var DATA = 'TRI 2014: NA 2014|tri2014|TRI2014_NA2014.FDB|tree.conf', LABEL = DATA.split('|')[0];
	var coarse = matchMedia('(pointer: coarse)');
	var EF = 'https://enviro.epa.gov/enviro/tris_control_v2.tris_print?tris_id=';

	var T = null, dt = null, view = [], chosen = null, chosenCount = 0, anchor = -1, hit = {row: -1, col: 0}, sorted = null;
	var modified = false, accounting = null, near = null, history = [], iHistory = 0, qname = '', condition = new Set(), node = G, busy = false, showSQL = false;

	/* ---- the engine ---- */
	var worker = new Worker('worker.js'), jobs = {}, jobId = 0;
	worker.onmessage = function (e) {
		var m = e.data, j = jobs[m.id];
		if (m.want) { bring(m.want); return; }
		if (!j) return;
		delete jobs[m.id];
		if (m.ok) j[0](m.result); else j[1](new Error(m.error));
	};
	worker.onerror = function () { say('The data engine could not start in this browser.'); };
	function ask(job, more) { return new Promise(function (ok, bad) { jobs[++jobId] = [ok, bad]; worker.postMessage(Object.assign({id: jobId, job: job}, more)); }); }
	async function bring(file) {
		try {
			var res = await fetch(file), total = +res.headers.get('content-length') || 0, got = 0, chunks = [];
			if (!res.ok) throw new Error('The data could not be loaded (' + res.status + '). Please try again.');
			for (var reader = res.body.getReader(), r; !(r = await reader.read()).done;) { chunks.push(r.value); got += r.value.length; if (/bin$/.test(file)) loading(got, total); }
			var data = new Uint8Array(got), at = 0;
			chunks.forEach(function (c) { data.set(c, at); at += c.length; });
			worker.postMessage({file: file, data: data.buffer}, [data.buffer]);
		} catch (e) { worker.postMessage({file: file, error: /loaded/.test(e.message) ? e.message : 'The data could not be loaded. Please check the connection and try again.'}); }
	}
	function say(text) { $('status').textContent = text; }
	function loading(got, total) {
		var mb = function (n) { return (n / 1048576).toFixed(1); }, bar = $('status').querySelector('progress');
		if (!bar) $('status').replaceChildren(el('span'), bar = el('progress'));
		$('status').firstChild.textContent = 'Loading data: ' + mb(got) + (total > got ? ' of ' + mb(total) : '') + ' MB';
		if (total >= got) { bar.max = total; bar.value = got; }
	}
	function wait(on) { busy = on; document.body.classList.toggle('busy', on); $('grid').setAttribute('aria-busy', String(on)); }

	/* ---- message boxes ---- */
	function dialog(title, body, buttons, cls) {
		return new Promise(function (done) {
			var d = el('dialog', {'aria-label': title, class: cls || ''}, [el('h2', {text: title}), el('div', {class: 'body'}, [].concat(body)), el('div', {class: 'buttons'})]), answer = null;
			(buttons || ['OK']).forEach(function (b) {
				var name = b.name || b;
				d.lastChild.append(el('button', {type: 'button', class: 'push', text: name, onclick: function () { if (b.check && !b.check(d)) return; answer = name; d.close(); }}));
			});
			d.addEventListener('close', function () { d.remove(); done(answer); });
			document.body.append(d); d.showModal();
			var first = d.querySelector('[data-first]') || d.lastChild.firstChild; if (first) first.focus();
		});
	}
	function msg(text, title, buttons) { return dialog(title || 'TRI.NET', el('p', {class: 'text', text: text}), buttons); }

	/* ---- the query ---- */
	function table() { return DATA.split('|')[1]; }
	function buildSQL() {
		modified = false;
		var s = TRI.buildSQL(T, {where: $('where').value.trim(), accounting: accounting, table: table()});
		if (s) $('sql').value = s;
	}
	function runQuery() {
		var sql = $('sql').value.trim(), typed = sql !== TRI.buildSQL(T, {where: $('where').value.trim(), accounting: accounting, table: table()});
		if (!sql) { msg('No Query specified.'); return Promise.resolve(false); }
		if (near) {
			var c = TRI.circle(near.lat, near.lon, near.miles), w = $('where').value.trim();
			if (typed) { msg('My TRI Neighborhood works with queries made with Build Query. Turn it off to run your own SQL.'); return Promise.resolve(false); }
			sql = TRI.buildSQL(T, {where: w ? w + ' AND (' + c + ')' : c, accounting: accounting, table: table()});
		}
		var heads = TRI.headings(T), net = TRI.isNet(T, accounting);
		wait(true); say('Running...');
		return ask('query', {sql: sql}).then(function (r) {
			var numbers = function (i) { return r.rows.length > 0 && r.rows.every(function (x) { return x[i] === null || typeof x[i] === 'number'; }); };
			var cols = !typed && r.cols.length === heads.length ? heads : r.cols.map(function (n, i) { return {name: n.toUpperCase(), data: /\(/.test(n) && numbers(i)}; });
			show(cols, r.rows, count(r.rows.length) + ' - ' + (net ? 'Net' : 'Gross') + ' accounting used' + (near ? ', in the neighborhood' : ''));
			return true;
		}).catch(function (e) { say('Ready'); msg(e.message, 'TRI.NET'); return false; }).finally(function () { wait(false); });
	}
	function count(n) { return n.toLocaleString('en-US') + (n === 1 ? ' record' : ' records'); }
	function cmdRun() {
		if (busy) return;
		if (!$('select').hidden) selectOK();
		if (modified) buildSQL();
		runQuery().then(function (ok) {
			if (!ok) return;
			history.length = iHistory; history.push(getState()); iHistory++;
			updateHistory();
		});
	}
	function getState() {
		var on = {};
		T.order.forEach(function (n) { T.lists[n].forEach(function (x) { if (x.on) on[n + '\t' + x.name.trim()] = 1; }); });
		return {on: on, near: near && Object.assign({}, near), where: $('where').value, sql: $('sql').value, name: qname, accounting: accounting};
	}
	function setState(s) {
		T.order.forEach(function (n) { T.lists[n].forEach(function (x) { x.on = !!s.on[n + '\t' + x.name.trim()]; }); });
		near = s.near || null; $('where').value = s.where || ''; $('sql').value = s.sql || ''; qname = s.name || ''; if ('accounting' in s) accounting = s.accounting;
		titles(); updateNear(); drawTree(); drawList(); modified = false;
	}
	function titles() { $('title').textContent = qname ? 'TRI.NET - ' + qname : 'TRI.NET'; }
	function newQuery() {
		T.order.forEach(function (n) { T.lists[n].forEach(function (x) { x.on = false; }); });
		near = null; $('where').value = ''; $('sql').value = ''; updateNear(); drawTree(); drawList();
	}
	function undo() {
		if (busy || !iHistory) return;
		iHistory--; updateHistory();
		if (!iHistory) { newQuery(); qname = ''; titles(); show([], [], 'Ready'); return; }
		setState(history[iHistory - 1]); runQuery();
	}
	function redo() {
		if (busy || iHistory >= history.length) return;
		iHistory++; updateHistory(); setState(history[iHistory - 1]); runQuery();
	}
	function updateHistory() {
		tool('undo', iHistory > 0 ? 'undo' : 'undo0'); tool('redo', iHistory < history.length ? 'redo' : 'redo0');
	}
	function updateNear() { tool('near', near ? 'nearon' : 'near'); }

	/* ---- Build Query ---- */
	var folded = {}; folded[TRI.F] = true;
	function drawTree() {
		var t = $('tree'), had = document.activeElement && t.contains(document.activeElement) && document.activeElement.dataset.node;
		t.replaceChildren();
		var line = function (name, depth, text) {
			var kids = T.kids[name] || [], open = !folded[name], isRoot = name === 'root';
			var n = isRoot ? 0 : TRI.picked(T, name).length + (open ? 0 : kids.reduce(function (s, k) { return s + TRI.picked(T, k).length; }, 0));
			var b = el('button', {type: 'button', role: 'treeitem', 'data-node': name, 'aria-level': depth + 1, 'aria-selected': String(name === node), style: 'padding-left:' + (4 + depth * 18) + 'px', class: n ? 'has' : '', tabindex: name === node ? 0 : -1}, [
				kids.length ? el('span', {class: 'fold', 'aria-hidden': 'true', text: open ? '\u2212' : '+'}) : null, el('img', {src: 'img/folder.png', width: 16, height: 16, alt: ''}), (text || name) + (n ? ' (' + n + ')' : '')]);
			if (kids.length) b.setAttribute('aria-expanded', String(open));
			b.addEventListener('click', function (e) {
				if (kids.length && !isRoot && (node === name || !T.lists[name] || e.target.className === 'fold')) folded[name] = open;
				node = name; drawTree(); drawList();
			});
			t.append(b);
			if (open) kids.forEach(function (k) { line(k, depth + 1); });
		};
		line('root', 0, LABEL);
		var back = had && t.querySelector('[data-node="' + CSS.escape(node) + '"]'); if (back) back.focus();
	}
	$('tree').addEventListener('keydown', function (e) {
		var all = [].slice.call(this.children), i = all.indexOf(document.activeElement), b = all[i];
		if (!b) return;
		var go = {ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1}[e.key], x = b.getAttribute('aria-expanded');
		if (go !== undefined) { e.preventDefault(); if (all[go]) all[go].focus(); }
		else if ((e.key === 'ArrowRight' && x === 'false') || (e.key === 'ArrowLeft' && x === 'true')) { e.preventDefault(); folded[b.dataset.node] = x === 'true'; node = b.dataset.node; drawTree(); drawList(); $('tree').querySelector('[aria-selected=true]').focus(); }
	});
	function drawList() {
		var l = T.lists[node], box = $('list'), q = $('find').value.trim().toLowerCase();
		$('context').textContent = node === 'Facility' || node === 'Chemical Group' ? 'Items in this context are ANDed' : l && T.kids[TRI.F].indexOf(node) >= 0 && node !== 'Large Aquatic Ecosystem' ? 'Items in this context are ORed' : '';
		$('findbox').hidden = !l || l.length < 60; if ($('findbox').hidden) q = '';
		box.replaceChildren.apply(box, (l || []).map(function (x, i) {
			if (q && (i === 0 || x.name.toLowerCase().indexOf(q) < 0)) return null;
			var c = el('input', {type: 'checkbox'}); c.checked = x.on;
			c.addEventListener('change', function () {
				modified = true; x.on = c.checked;
				if (i === 0) { l.forEach(function (y) { y.on = c.checked; }); drawList(); }
				drawTree();
			});
			return el('label', {}, [c, x.name]);
		}).filter(Boolean));
		if (!l) box.append(el('p', {style: 'padding:6px 10px;margin:0', text: 'Pick a folder on the left, then tick what you want to see.'}));
	}
	$('find').addEventListener('input', drawList);
	var before = null;
	function openSelect() {
		if (!T) return;
		if (!$('select').hidden) { $('select').hidden = true; $('build').setAttribute('aria-expanded', 'false'); return; }
		before = getState().on; node = G; folded[TRI.D] = false; folded[G] = false; drawTree(); drawList();
		$('select').hidden = false; $('build').setAttribute('aria-expanded', 'true');
		$('tree').querySelector('[aria-selected=true]').focus();
	}
	function closeSelect() { $('select').hidden = true; $('build').setAttribute('aria-expanded', 'false'); $('build').focus(); }
	function selectOK() { closeSelect(); buildSQL(); }

	/* ---- the Query Table ---- */
	function isNum(c) { return c.data; }
	function fmt(c, v) {
		if (v === null || v === undefined) return '';
		if (typeof v !== 'number') return String(v);
		if (c.percent) return (v * 100).toFixed(1) + ' %';
		if (!c.data) return String(v);
		// Windows rounds halves away from zero, and so do we
		var r = Math.round(Math.abs(v) + Number.EPSILON * Math.abs(v)); return (v < 0 && r ? '-' : '') + r.toLocaleString('en-US');
	}
	var ctx = el('canvas').getContext('2d'); ctx.font = '14px Tahoma, Verdana, sans-serif';
	function show(cols, rows, text) {
		dt = cols.length ? {cols: cols, rows: rows} : null; sorted = null; anchor = -1; hit = {row: rows.length ? 0 : -1, col: 0};
		view = new Uint32Array(rows.length); for (var i = 0; i < rows.length; i++) view[i] = i;
		chosen = new Uint8Array(rows.length); chosenCount = 0;
				cols.forEach(function (c, j) {
			var w = Math.min(ctx.measureText(c.name).width + 26, !c.data ? 170 : coarse.matches && innerWidth < 620 ? 124 : 150), step = Math.max(1, Math.floor(rows.length / 150));
			for (var k = 0; k < rows.length; k += step) w = Math.max(w, ctx.measureText(fmt(c, rows[k][j])).width + 18);
			c.w = Math.round(Math.max(56, Math.min(w, innerWidth < 440 ? (c.data ? 150 : 172) : innerWidth < 620 ? 190 : 300)));
		});
		var g = $('grid'); g.scrollTop = g.scrollLeft = 0;
		g.setAttribute('aria-rowcount', rows.length + 1); g.setAttribute('aria-colcount', cols.length);
		drawHeads(); drawLines(true); say(text);
	}
	function rowHeight() { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--row')); }
	function markWidth() { return coarse.matches ? 44 : 34; }
	function drawHeads() {
		var h = $('heads'); h.replaceChildren();
		if (!dt) { $('sizer').style.cssText = ''; return; }
		h.append(el('button', {type: 'button', class: 'corner', title: 'Select all', 'aria-label': 'Select all rows', tabindex: -1, onclick: selectAll}));
		dt.cols.forEach(function (c, j) {
			var up = sorted && sorted.col === j ? sorted.dir : 0;
			var b = el('button', {type: 'button', class: 'sort', tabindex: -1, title: c.name, text: (up ? (up > 0 ? '\u25B2 ' : '\u25BC ') : '') + c.name, onclick: function () { sort(j); }});
			var d = el('div', {role: 'columnheader', class: 'head' + (isNum(c) ? ' num' : ''), 'data-col': j, style: 'width:' + c.w + 'px', 'aria-sort': up ? (up > 0 ? 'ascending' : 'descending') : 'none'}, [b, el('span', {class: 'grip'})]);
			d.lastChild.addEventListener('pointerdown', function (e) {
				e.preventDefault(); e.stopPropagation();
				var x = e.clientX, w = c.w, grip = e.target; grip.setPointerCapture(e.pointerId);
				grip.onpointermove = function (m) { c.w = Math.max(30, w + m.clientX - x); d.style.width = c.w + 'px'; drawLines(true); };
				grip.onpointerup = grip.onpointercancel = function () { grip.onpointermove = null; };
			});
			h.append(d);
		});
	}
	var last = '';
	function drawLines(force) {
		var box = $('lines'), g = $('grid'), rh = rowHeight();
		if (!dt) { box.replaceChildren(); last = ''; return; }
		var width = markWidth() + dt.cols.reduce(function (s, c) { return s + c.w; }, 0);
		$('sizer').style.width = width + 'px'; $('sizer').style.height = rh * (view.length + 1) + 'px';
		var from = Math.max(0, Math.floor(g.scrollTop / rh) - 6), to = Math.min(view.length, from + Math.ceil(g.clientHeight / rh) + 14), key = from + ':' + to;
		if (!force && key === last) return;
		last = key;
		var out = document.createDocumentFragment();
		for (var i = from; i < to; i++) {
			var r = dt.rows[view[i]], line = el('div', {role: 'row', class: 'line' + (i % 2 ? ' alt' : '') + (chosen[view[i]] ? ' sel' : ''), 'data-row': i, 'aria-rowindex': i + 2, 'aria-selected': chosen[view[i]] ? 'true' : 'false', style: 'top:' + rh * (i + 1) + 'px'});
			line.append(el('span', {class: 'mark', 'aria-hidden': 'true', text: hit.row === i ? '\u25B8' : ''}));
			for (var j = 0; j < dt.cols.length; j++) {
				var c = dt.cols[j], s = fmt(c, r[j]);
				line.append(el('span', {role: 'gridcell', id: hit.row === i && hit.col === j ? 'cur' : null, class: 'cell' + (isNum(c) ? ' num' : coarse.matches && ctx.measureText(s).width > c.w - 13 ? ' long' : '') + (hit.row === i && hit.col === j ? ' cur' : ''), 'data-col': j, style: 'width:' + c.w + 'px', text: s, title: s.length > 18 ? s : null}));
			}
			out.append(line);
		}
		box.replaceChildren(out);
		if ($('cur')) g.setAttribute('aria-activedescendant', 'cur'); else g.removeAttribute('aria-activedescendant');
	}
	$('grid').addEventListener('scroll', function () { drawLines(); }, {passive: true});
	new ResizeObserver(function () { drawLines(true); }).observe($('grid'));
	coarse.addEventListener('change', function () { drawHeads(); drawLines(true); });
	function sort(j) {
		if (!dt || busy) return;
		var dir = sorted && sorted.col === j ? -sorted.dir : 1, rows = dt.rows, cmp = new Intl.Collator('en-US').compare;
		var order = Array.from(view);
		order.sort(function (x, y) {
			var a = rows[x][j], b = rows[y][j];
			if (a === b) return x - y;
			if (a === null) return -dir; if (b === null) return dir;
			return dir * (typeof a === 'number' && typeof b === 'number' ? a - b : cmp(String(a), String(b))) || x - y;
		});
		view = Uint32Array.from(order); sorted = {col: j, dir: dir}; drawHeads(); drawLines(true);
	}
	function choose(i, on) { var k = view[i]; if (!!chosen[k] !== on) { chosen[k] = on ? 1 : 0; chosenCount += on ? 1 : -1; } }
	function selectAll() { if (!dt) return; chosen.fill(1); chosenCount = view.length; drawLines(true); picks(); }
	function picks() { if (dt) say(count(view.length) + ', ' + chosenCount.toLocaleString('en-US') + ' selected'); }
	function pickRow(i, e) {
		if (e.shiftKey && anchor >= 0) { if (!e.ctrlKey) { chosen.fill(0); chosenCount = 0; } for (var k = Math.min(anchor, i); k <= Math.max(anchor, i); k++) choose(k, true); }
		else if (e.ctrlKey || e.metaKey || e.pointerType === 'touch') { choose(i, !chosen[view[i]]); anchor = i; }
		else { chosen.fill(0); chosenCount = 0; choose(i, true); anchor = i; }
		hit.row = i; drawLines(true); picks();
	}
	function spot(e) {
		var c = e.target.closest('.cell, .mark, .head'); if (!c || !dt) return null;
		var l = c.closest('.line'); return {row: l ? +l.dataset.row : -1, col: c.dataset.col === undefined ? -1 : +c.dataset.col, mark: c.classList.contains('mark')};
	}
	var press = 0, drag = false, held = false;
	$('grid').addEventListener('pointerdown', function (e) {
		var s = spot(e); held = false;
		if (!s) return;
		if (e.pointerType === 'touch') {
			// a long press stands in for the right mouse button
			var x = e.clientX, y = e.clientY; clearTimeout(press);
			press = setTimeout(function () { if (s.mark) return; held = true; hit = {row: s.row, col: s.col}; drawLines(true); gridMenu(x, y); }, 550);
			return;
		}
		if (e.button !== 0) return;
		if (s.mark) { pickRow(s.row, e); drag = true; } else if (s.row >= 0) { hit = {row: s.row, col: s.col}; drawLines(true); }
	});
	$('grid').addEventListener('pointermove', function (e) {
		if (e.pointerType === 'touch') return;
		if (!drag || !(e.buttons & 1)) { drag = false; return; }
		var t = document.elementFromPoint(e.clientX, e.clientY), l = t && t.closest('.line');
		if (l && +l.dataset.row !== hit.row) { var i = +l.dataset.row; if (!e.ctrlKey) { chosen.fill(0); chosenCount = 0; } for (var k = Math.min(anchor, i); k <= Math.max(anchor, i); k++) choose(k, true); hit.row = i; drawLines(true); picks(); }
	});
	['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { $('grid').addEventListener(n, function () { clearTimeout(press); drag = false; }); });
	$('grid').addEventListener('scroll', function () { clearTimeout(press); }, {passive: true});
	$('grid').addEventListener('click', function (e) {
		if (held) { e.preventDefault(); e.stopPropagation(); held = false; return; }
		if (e.pointerType !== 'touch') return;
		var s = spot(e); if (!s || s.row < 0) return;
		if (s.mark) pickRow(s.row, e); else { hit = {row: s.row, col: s.col}; drawLines(true); }
	}, true);
	$('grid').addEventListener('contextmenu', function (e) {
		var s = spot(e); if (!s) return;
		e.preventDefault(); if (held || s.col < 0) return;
		hit = {row: s.row, col: s.col}; drawLines(true); gridMenu(e.clientX, e.clientY);
	});
	function reveal() {
		var g = $('grid'), rh = rowHeight(), top = rh * hit.row, left = dt.cols.slice(0, hit.col).reduce(function (s, c) { return s + c.w; }, 0), w = dt.cols[hit.col].w, m = markWidth();
		if (top < g.scrollTop) g.scrollTop = top; else if (top + 2 * rh > g.scrollTop + g.clientHeight) g.scrollTop = top + 2 * rh - g.clientHeight;
		if (left < g.scrollLeft) g.scrollLeft = left; else if (left + w + m > g.scrollLeft + g.clientWidth) g.scrollLeft = left + w + m - g.clientWidth;
		drawLines(true);
	}
	$('grid').addEventListener('keydown', function (e) {
		if (!dt || e.target !== this) return;
		var page = Math.max(1, Math.floor(this.clientHeight / rowHeight()) - 2), n = view.length, r = hit.row, c = hit.col, k = e.key;
		if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'a') { e.preventDefault(); selectAll(); return; }
		if (k === 'ArrowDown') r++; else if (k === 'ArrowUp') r--; else if (k === 'PageDown') r += page; else if (k === 'PageUp') r -= page;
		else if (k === 'Home') { if (e.ctrlKey) r = 0; else c = 0; } else if (k === 'End') { if (e.ctrlKey) r = n - 1; else c = dt.cols.length - 1; }
		else if (k === 'ArrowRight') c++; else if (k === 'ArrowLeft') c--;
		else if (k === ' ' && r >= 0) { e.preventDefault(); choose(r, !chosen[view[r]]); anchor = r; drawLines(true); picks(); return; }
		else if (k === 's' && !e.ctrlKey && !e.metaKey) { sort(c); return; }
		else if (k === 'ContextMenu' || (k === 'F10' && e.shiftKey)) { e.preventDefault(); reveal(); var b = ($('cur') || this).getBoundingClientRect(); gridMenu(b.left + 20, b.bottom); return; }
		else return;
		e.preventDefault(); hit = {row: Math.max(0, Math.min(n - 1, r)), col: Math.max(0, Math.min(dt.cols.length - 1, c))}; reveal();
	});

	/* ---- menus ---- */
	var openMenu = null;
	function closeMenu(back) { if (!openMenu) return; var m = openMenu; openMenu = null; m.box.remove(); if (m.from) m.from.setAttribute('aria-expanded', 'false'); if (back) (m.from || $('grid')).focus(); }
	function menu(items, x, y, from) {
		closeMenu();
		var box = el('div', {class: 'menu', role: 'menu'});
		var draw = function (list, sub, after) {
			list.forEach(function (it) {
				if (!it) { box.append(el('hr')); return; }
				var b = el('button', {type: 'button', role: it.checked === undefined ? 'menuitem' : 'menuitemcheckbox', tabindex: -1, 'aria-checked': it.checked === undefined ? null : String(it.checked), 'aria-disabled': it.off ? 'true' : null, 'aria-expanded': it.sub ? 'false' : null, class: sub ? 'sub' : ''},
					[el('span', {class: 'tick', 'aria-hidden': 'true', text: it.checked ? '\u2713' : ''}), it.text, el('span', {class: 'key', text: it.sub ? '\u25B8' : it.key || ''})]);
				b.addEventListener('click', function () {
					if (it.off) return;
					if (it.sub) {
						if (b.getAttribute('aria-expanded') === 'true') { b.setAttribute('aria-expanded', 'false'); b.lastChild.textContent = '\u25B8'; for (var k = 0; k < it.sub.length; k++) b.nextSibling.remove(); }
						else { b.setAttribute('aria-expanded', 'true'); b.lastChild.textContent = '\u25BE'; draw(it.sub, true, b); fit(); b.nextSibling.focus(); }
						return;
					}
					closeMenu(true); it.run();
				});
				if (after) { after.after(b); after = b; } else box.append(b);
			});
		};
		var fit = function () { var r = box.getBoundingClientRect(); box.style.left = Math.max(4, Math.min(x, innerWidth - r.width - 4)) + 'px'; box.style.top = Math.max(4, Math.min(y, innerHeight - r.height - 4)) + 'px'; };
		draw(items);
		document.body.append(box); fit();
		openMenu = {box: box, from: from}; if (from) from.setAttribute('aria-expanded', 'true');
		var f = box.querySelector('button:not([aria-disabled])') || box.querySelector('button'); if (f) f.focus();
		box.addEventListener('keydown', function (e) {
			var all = [].slice.call(box.querySelectorAll('button')), i = all.indexOf(document.activeElement), go = {ArrowDown: (i + 1) % all.length, ArrowUp: (i + all.length - 1) % all.length, Home: 0, End: all.length - 1}[e.key];
			if (go !== undefined) { e.preventDefault(); all[go].focus(); }
			else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(true); }
			else if (e.key === 'Tab') closeMenu();
			else if (e.key === 'ArrowRight' && all[i] && all[i].getAttribute('aria-expanded') === 'false') { e.preventDefault(); all[i].click(); }
			else if (from && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
				e.preventDefault(); var bar = [].slice.call($('menubar').children), n = bar[(bar.indexOf(from) + (e.key === 'ArrowRight' ? 1 : bar.length - 1)) % bar.length]; n.click();
			}
		});
	}
	addEventListener('pointerdown', function (e) { if (openMenu && !openMenu.box.contains(e.target) && !(openMenu.from && openMenu.from.contains(e.target))) closeMenu(); }, true);
	addEventListener('blur', function () { closeMenu(); });

	var GUIDE = 'https://19january2017snapshot.epa.gov/toxics-release-inventory-tri-program/';
	function go(url) { window.open(url, '_blank', 'noopener'); }
	var MENUS = {
		File: function () { return [{text: 'New Query', run: newQuery}, {text: 'Open Query', key: 'F3', run: openQuery}, {text: 'Save Query As..', key: 'F2', run: saveQuery}, null,
			{text: 'Send To', sub: [{text: 'Spreadsheet', run: toSheet}, {text: 'Notepad', run: toNotepad}, {text: 'Browser', run: toBrowser}]}]; },
		Map: function () { return [{text: 'Select All', run: selectAll}, null, {text: 'Map in Browser', key: 'F9', run: mapIt}, {text: 'Map with KML', key: 'F10', run: toKML}]; },
		Query: function () { return [{text: 'Run Query', run: cmdRun}, {text: 'Show SQL', checked: showSQL, run: toggleSQL}, {text: 'Build Query', key: 'F4', run: openSelect}, {text: 'Undo Query', off: !iHistory, run: undo}, {text: 'Redo Query', off: iHistory >= history.length, run: redo}, null,
			{text: 'My TRI Neighborhood', checked: !!near, run: neighborhood}]; },
		Data: function () { return [{text: 'Get Data..', run: getData}, {text: 'Metadata', run: function () { go(GUIDE + 'trinet-metadata_.html'); }}, null, {text: 'Import', run: importList}, null,
			{text: 'Use Gross Accounting', checked: accounting === 'gross', run: function () { account('gross'); }}, {text: 'Use Net Accounting', checked: accounting === 'net', run: function () { account('net'); }}]; },
		Help: function () { return [{text: 'About TRI.NET', run: about}, {text: 'How to get around', run: help}, null, {text: "Users' Guide", run: function () { go(GUIDE + 'trinet-users-guide_.html'); }}, {text: 'Tutorial', run: function () { go(GUIDE + 'trinet-tutorial-examples_.html'); }},
			{text: 'Quick Start', run: function () { go(GUIDE + 'trinet-quick-start_.html'); }}, {text: 'FAQ', run: function () { go(GUIDE + 'trinet-frequent-questions_.html'); }}]; }
	};
	Object.keys(MENUS).forEach(function (name) {
		var b = el('button', {type: 'button', role: 'menuitem', 'aria-haspopup': 'true', 'aria-expanded': 'false', text: name, onclick: function () {
			if (openMenu && openMenu.from === b) { closeMenu(true); return; }
			var r = b.getBoundingClientRect(); menu(MENUS[name](), r.left, r.bottom, b);
		}});
		b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && openMenu && openMenu.from && openMenu.from !== b) b.click(); });
		$('menubar').append(b);
	});
	$('menubar').addEventListener('keydown', function (e) {
		var all = [].slice.call(this.children), i = all.indexOf(document.activeElement);
		if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); all[(i + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length].focus(); } else if (e.key === 'ArrowDown') { e.preventDefault(); all[i].click(); }
	});

	var TOOLS = [['new', 'New Query', newQuery], ['open', 'Open Query', openQuery], ['save', 'Save Query As..', saveQuery], null, ['browser', 'Send to Browser', toBrowser], ['notepad', 'Send to Notepad', toNotepad], ['sheet', 'Send to Spreadsheet', toSheet], null,
		['map', 'Map in Browser', mapIt], ['kml', 'Map with KML', toKML], null, ['near', 'My TRI Neighborhood', neighborhood], null, ['undo', 'Undo Query', undo], ['redo', 'Redo Query', redo], null, ['update', 'Get Data..', getData]];
	TOOLS.forEach(function (t) { $('toolbar').append(t ? el('button', {type: 'button', id: 'tool-' + t[0], title: t[1], 'aria-label': t[1], onclick: t[2]}, [el('img', {src: 'img/' + t[0] + '.png', alt: ''})]) : el('i')); });
	function tool(id, img) { $('tool-' + id).firstChild.src = 'img/' + img + '.png'; }

	/* ---- the right-click menu ---- */
	function cellText() { if (hit.row < 0) return dt.cols[hit.col].name; var v = dt.rows[view[hit.row]][hit.col]; return v === null ? '' : String(v); }
	function gridMenu(x, y) {
		var c = dt.cols[hit.col], name = TRI.plain(c.name), onHead = hit.row < 0, isTri = name === 'TRIF ID', text = cellText();
		var same = {'TRI Industry': 'Industry', 'TRI NAICS': 'NAICS', 'TRIF ID': 'Facility', DCN: 'Form', 'EPA Region': 'Region', Watershed: 'WaterShed', Fips: 'County'}[name] || name;
		var can = !onHead && TRI.DRILL.some(function (d) { return d[0] === same; }) || (!onHead && name === 'State Postal Code');
		var items = [{text: 'Drill Down', off: !can, sub: TRI.DRILL.map(function (d) { return {text: d[0], off: d[0] === same, run: function () { drill(d, name, text); }}; })},
			{text: 'Virtual Earth Map', off: !isTri || onHead, run: function () { earth(text); }},
			{text: 'EPA Report', off: !isTri || onHead, sub: [{text: 'Envirofacts', run: function () { go(EF + encodeURIComponent(text)); }}, {text: 'Demographics', run: function () { people(text); }}, {text: 'Enforcements', run: function () { frs(text, 'https://echo.epa.gov/detailed-facility-report?fid='); }}, {text: 'FRS', run: function () { frs(text, 'https://frs-public.epa.gov/ords/frs_public2/fii_query_detail.disp_program_facility?p_registry_id='); }}]},
			{text: 'Google search', off: onHead, run: function () { go('https://www.google.com/search?q=' + encodeURIComponent(text)); }},
			{text: "What's this", run: function () { whatsThis(c.name); }},
			{text: 'Trend Analysis', off: !onHead || !c.data, run: function () { analyze(false); }}, {text: 'Change Analysis', off: !onHead || !c.data, run: function () { analyze(true); }},
			{text: 'Condition', off: !isTri || hit.col !== 0, sub: [{text: "What's This?", run: function () { whatsThis('Condition'); }}].concat(['Set', 'And', 'Or', 'Xor', 'Use'].map(function (w) { return {text: w, run: function () { conditionSet(w); }}; }))}];
		menu(items, x, y);
	}
	var COLUMN = {'TRIF ID': 'tri', DCN: 'dcn', Chemical: 'chemical', 'TRI Industry': 'iname', 'TRI NAICS': 'nname', Parent: 'parent', 'Parent DUNS': 'pduns', Tract: 'tract', 'Metro Area': 'msa', Watershed: 'hucs', 'Tribal Land': 'tribal_name', 'EPA Region': 'region', State: 'state', 'State Postal Code': 'spc', County: 'county', Fips: 'fips', Zip: 'zip', City: 'city'};
	function drill(d, name, text) {
		T.lists[G].forEach(function (x) { var p = TRI.plain(x.name); if (p === d[2] || ((d[0] === 'County' || d[0] === 'City') && p === 'State')) x.on = true; });
		var w = $('where'), s = COLUMN[name] + (text === '' ? ' is null' : name === 'EPA Region' ? '=' + text : "='" + text.replace(/'/g, "''") + "'");
		if (!w.value.trim()) w.value = s; else if (w.value.indexOf(s) < 0) w.value = w.value + ' AND (' + s + ')';
		drawTree(); drawList(); modified = true; cmdRun();
	}
	function analyze(change) {
		var r = TRI.byYear(dt.cols, Array.from(view, function (i) { return dt.rows[i]; }), hit.col, change);
		if (!r) { msg("Expecting 'Year' as a GROUPING variable.", 'TRI.Net'); return; }
		show(r.cols, r.rows, count(r.rows.length) + ' found' + (near ? ' in the neighborhood' : ''));
	}
	function conditionSet(w) {
		var here = new Set(dt.rows.map(function (r) { return r[0]; }));
		if (w === 'Use') { var rows = Array.from(view, function (i) { return dt.rows[i]; }).filter(function (r) { return condition.has(r[0]); }); show(dt.cols, rows, count(rows.length) + ' found'); return; }
		if (w === 'Set') condition = here;
		if (w === 'And') condition = new Set(Array.from(condition).filter(function (t) { return here.has(t); }));
		if (w === 'Or') here.forEach(function (t) { condition.add(t); });
		if (w === 'Xor') here.forEach(function (t) { if (condition.has(t)) condition.delete(t); else condition.add(t); });
		msg('Condition Set contains ' + condition.size.toLocaleString('en-US') + ' facilities.', 'TRI.Net');
	}
	var words = null;
	function whatsThis(name) {
		(words ? Promise.resolve(words) : fetch('data/whatsthis.txt').then(function (r) { return r.text(); }).then(function (t) {
			words = {}; t.split('\n').forEach(function (l) { var i = l.indexOf('\t'); if (i > 0) words[l.slice(0, i)] = l.slice(i + 1); }); return words;
		})).then(function (w) {
			var t = w[name] || w[TRI.plain(name)] || w[TRI.plain(name).replace(/^TRI /, '')];
			if (!t) { msg('No metadata for this item.'); return; }
			var p = el('div', {}); p.innerHTML = t; // our own cleaned copy of his whatsthis.txt
			dialog('TRI Metadata', [el('p', {}, [el('b', {text: name})]), p]);
		}, function () { msg('No metadata information.'); });
	}

	/* ---- maps ---- */
	function places(list) { return ask('places', {list: list}).then(function (r) { return r.rows.map(function (x) { return {tri: x[0], lat: x[1], lon: x[2], name: x[3], address: x[4], place: x[5], ej1: x[6], ej3: x[7], frs: x[8], url: EF + encodeURIComponent(x[0])}; }); }); }
	function selected() {
		if (!dt || busy) return null;
		if (dt.cols[0].name !== 'TRIF ID') { msg('TRIF Id(s) needed for mapping. Select TRIF ID in Build Query and try again.', 'TRI to Earth'); return null; }
		if (!chosenCount) { msg('No rows selected. Mark the selection on the blue border and try again, or choose Select All in the Map menu.', 'TRI to Earth'); return null; }
		var l = new Set(); view.forEach(function (i) { if (chosen[i]) l.add(dt.rows[i][0]); });
		wait(true); say('Finding them on the map...');
		return places(Array.from(l)).then(function (p) { if (!p.length) msg('No Lat/Long information available for this selection.', 'TRI to Earth'); return p; }).catch(function (e) { msg(e.message); return []; }).finally(function () { wait(false); picks(); });
	}
	function mapIt() { var s = selected(); if (s) s.then(function (p) { if (p.length) TRIMAP.show(p, near); }); }
	function earth(tri) { places([tri]).then(function (p) { if (p.length) TRIMAP.show(p, null, {satellite: true}); else msg('No Lat/Long information available for this selection.', 'TRI to Earth'); }, function (e) { msg(e.message); }); }
	function people(tri) { places([tri]).then(function (p) { if (p.length) dialog(p[0].name, TRIMAP.demographics(p[0]), ['Close'], 'wide'); else msg('No Lat/Long information available for this selection.', 'TRI to Earth'); }, function (e) { msg(e.message); }); }
	function frs(tri, url) {
		ask('facility', {tri: tri}).then(function (r) {
			var id = r.rows.length && r.rows[0][0];
			if (!id) { msg('No FRS information available for this selection.', 'TRI to FRS'); return; }
			go(url + id);
		});
	}
	function xml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
	function toKML() {
		var s = selected(); if (!s) return;
		s.then(function (list) {
			if (!list.length) return;
			var k = ['<?xml version="1.0" encoding="UTF-8"?>', '<kml xmlns="http://www.opengis.net/kml/2.2">', '<Document>', '<name>TRI.NET ' + new Date().toLocaleString('en-US') + '</name>',
				'<Style id="style1"><IconStyle><Icon><href>https://maps.google.com/mapfiles/ms/micons/red-dot.png</href></Icon></IconStyle></Style>'];
			list.forEach(function (p) {
				k.push('<Placemark>', '<name></name>', '<styleUrl>#style1</styleUrl>', '<description><![CDATA[<div>' + xml(p.name.toUpperCase()) + '<br>' + xml(p.address) + '<br>' + xml(p.place) + '</div><br>',
					'<div><a href="' + xml(p.url) + '">EPA Envirofacts Report</a></div>' + (p.frs ? '<div><a href="https://echo.epa.gov/detailed-facility-report?fid=' + p.frs + '">EPA Inspections Report</a></div>' : '') + ']]></description>', '<Point><coordinates>' + p.lon + ',' + p.lat + ',0</coordinates></Point>', '</Placemark>');
			});
			if (near) {
				var ring = [], a = near.lat * Math.PI / 180, o = near.lon * Math.PI / 180, d = near.miles / 3963.19;
				for (var i = 0; i <= 360; i++) { var b = 2 * Math.PI * i / 360, y = Math.asin(Math.sin(a) * Math.cos(d) + Math.cos(a) * Math.sin(d) * Math.cos(b)), x = o + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(a), Math.cos(d) - Math.sin(a) * Math.sin(y)); ring.push((x * 180 / Math.PI).toFixed(6) + ',' + (y * 180 / Math.PI).toFixed(6) + ',0'); }
				k.push('<Placemark><name>Buffer</name><Style><LineStyle><width>0.5</width></LineStyle><PolyStyle><color>3dff0000</color></PolyStyle></Style><Polygon><tessellate>1</tessellate><outerBoundaryIs><LinearRing><coordinates>', ring.join('\n'), '</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>');
			}
			k.push('</Document>', '</kml>'); save(k.join('\r\n'), stamp('.kml'), 'application/vnd.google-earth.kml+xml');
		});
	}

	/* ---- Send To, Save and Open ---- */
	function stamp(ext) { var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); }; return 'TRI.Net_' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + ext; }
	function save(text, name, type) {
		var u = URL.createObjectURL(new Blob([text], {type: type || 'text/plain'})), a = el('a', {href: u, download: name});
		document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
	}
	function raw(v) { return v === null || v === undefined ? '' : String(v); }
	function toSheet() {
		if (!dt) { nothing(); return; }
		var q = function (s) { return '"' + s.replace(/"/g, '""') + '"'; }, out = [q('Search Query: ' + $('sql').value), '', dt.cols.map(function (c) { return q(c.name); }).join(',')];
		view.forEach(function (i) { out.push(dt.rows[i].map(function (v) { var s = raw(v); return q(typeof v !== 'number' && /^[-+=@]/.test(s) ? ' ' + s : s); }).join(',')); });
		save('\ufeff' + out.join('\r\n') + '\r\n', stamp('.csv'), 'text/csv');
	}
	function nothing() { msg('There is no table to send yet. Run a query first.'); }
	function toNotepad() {
		if (!dt) { nothing(); return; }
		var out = [dt.cols.map(function (c) { return c.name; }).join('\t')]; view.forEach(function (i) { out.push(dt.rows[i].map(raw).join('\t')); });
		var text = out.join('\r\n') + '\r\n', few = out.length > 2001, area = el('textarea', {rows: 18, readonly: '', wrap: 'off', 'aria-label': 'Table as text', 'data-first': ''}); area.value = few ? out.slice(0, 2001).join('\n') : out.join('\n');
		dialog('Notepad', [area].concat(few ? el('p', {class: 'note', text: 'The first 2,000 rows are shown. Save and Copy take all ' + (out.length - 1).toLocaleString('en-US') + '.'}) : []), [{name: 'Save', check: function () { save(text, stamp('.txt')); return false; }},
			{name: 'Copy', check: function () { navigator.clipboard.writeText(text).then(function () { say('Copied.'); }, function () { area.select(); }); return false; }}, 'Close'], 'wide');
	}
	function toBrowser() {
		if (!dt) { nothing(); return; }
		var sums = dt.cols.map(function (c, j) { return c.data ? dt.rows.reduce(function (s, r) { return s + (r[j] || 0); }, 0) : null; }), groups = dt.cols.filter(function (c) { return !c.data; }).length;
		var filters = [].concat.apply([], T.kids[TRI.F].map(function (n) { return TRI.picked(T, n).map(function (x) { return x.name.trim(); }); }));
		var h = ['<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>TRI.Net Report</title><style>body{background:#fff;font:10pt/1.3 Verdana,sans-serif;color:#000;margin:0;padding:0 20px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #888;padding:1px 4px;font-size:85%}th{background:#d0e0ff}.c{background:#d0e0ff;text-align:center}.r{text-align:right}</style></head><body><h2>TRI.Net Report</h2><p>Data: ' + xml(LABEL) + '<br>'];
		if (dt.cols.some(function (c) { return c.data && !/count/i.test(c.name); })) h.push('Amounts shown for Releases, Transfers, and Waste Quantities are Pounds.<br>');
		if (filters.length) h.push(xml(filters.join(', ')) + '.'); if ($('where').value.trim()) h.push('<br>' + xml($('where').value.trim()));
		h.push('</p><table><tr><th>Row #</th>' + dt.cols.map(function (c) { return '<th>' + xml(c.name) + '</th>'; }).join('') + '</tr>');
		view.forEach(function (i, n) { h.push('<tr><td class="c">' + (n + 1) + '</td>' + dt.rows[i].map(function (v, j) { return dt.cols[j].data ? '<td class="r">' + fmt(dt.cols[j], v) + '</td>' : '<td>' + xml(raw(v)) + '</td>'; }).join('') + '</tr>'); });
		h.push('<tr><th></th>' + (groups ? '<th colspan="' + groups + '">Total</th>' : '') + dt.cols.map(function (c, j) { return c.data ? '<th class="r">' + (c.percent || /count/i.test(c.name) && groups && !/activit|form|practices|control count|prevention|modifications|degreasing|finishing/i.test(c.name) ? '' : fmt(c, sums[j])) + '</th>' : ''; }).join('') + '</tr></table><p>TRI.Net ' + new Date().toLocaleString('en-US') + '</p></body></html>');
		var u = URL.createObjectURL(new Blob([h.join('\n')], {type: 'text/html'}));
		if (!window.open(u, '_blank')) save(h.join('\n'), stamp('.htm'), 'text/html');
		setTimeout(function () { URL.revokeObjectURL(u); }, 600000);
	}
	function saveQuery() {
		var input = el('input', {type: 'text', 'aria-label': 'File name', 'data-first': ''}); input.value = qname || 'My query.txt';
		dialog('Save Query As', el('div', {class: 'field'}, [el('span', {text: 'File name:'}), input]), ['Save', 'Cancel']).then(function (a) {
			if (a !== 'Save' || !input.value.trim()) return;
			qname = input.value.trim(); if (!/\.\w+$/.test(qname)) qname += '.txt'; titles();
			var out = [];
			T.order.forEach(function (n) { T.lists[n].forEach(function (x) { if (x.on) out.push(n + '=' + x.name.trim()); }); });
			if (near) out.push('neighborhood=' + near.lat + ',' + near.lon + '\t' + near.address + '\t' + near.miles);
			out.push('name=' + qname); if ($('where').value.trim()) out.push('where=' + $('where').value.trim()); if ($('sql').value.trim()) out.push('sql=' + $('sql').value.trim().replace(/\s*\n\s*/g, ' ')); out.push('data=' + DATA);
			save(out.join('\r\n') + '\r\n', qname);
		});
	}
	function readQuery(text, name) {
		var s = {on: {}, where: '', sql: '', name: name, accounting: null}, other = '';
		text.split(/\r?\n/).forEach(function (l) {
			var i = l.indexOf('='); if (i < 0) return;
			var k = l.slice(0, i).trim(), v = l.slice(i + 1).trim();
			if (k === 'data') { if (v.split('|')[0] !== LABEL) other = v.split('|')[0]; }
			else if (k === 'where') s.where = v; else if (k === 'sql') s.sql = v; else if (k === 'name' || k === 'trend') return;
			else if (k === 'neighborhood') { var a = v.split('\t'), p = a[0].split(','); if (a.length > 2 && isFinite(p[0]) && isFinite(p[1]) && +a[2] > 0) s.near = {lat: +p[0], lon: +p[1], address: a[1], miles: +a[2]}; }
			else s.on[k + '\t' + v] = 1;
		});
		var load = function () { setState(s); if (Object.keys(s.on).length) buildSQL(); cmdRun(); };
		if (!other) { load(); return; }
		s.sql = s.sql.replace(/\btri(\d{4}|all)\b/gi, table());
		msg('This query requires data which is not installed:\n\n    --> ' + other + '\n\nWould you like to run it on ' + LABEL + '?', 'Data Installer', ['Yes', 'No']).then(function (a) { if (a === 'Yes') load(); });
	}
	function openQuery() {
		var pick = null, file = el('input', {type: 'file', accept: '.txt,text/plain', 'aria-label': 'A saved query'}), list = el('ul', {class: 'examples'});
		EXAMPLES.forEach(function (x) { list.append(el('li', {}, [el('button', {type: 'button', onclick: function () { pick = x; this.closest('dialog').close(); }}, [el('b', {text: x[0]}), x[1]])])); });
		file.addEventListener('change', function () { if (!file.files[0]) return; var f = file.files[0]; f.text().then(function (t) { file.closest('dialog').close(); readQuery(t, f.name); }); });
		dialog('Open Query', [el('p', {text: 'Examples, made for this site:'}), list, el('p', {text: 'Or a query you saved:'}), file], ['Cancel']).then(function () { if (pick) readQuery(pick[2].join('\n'), pick[0]); });
	}

	/* ---- the other windows ---- */
	function neighborhood() {
		var at = near && {lat: near.lat, lon: near.lon}, addr = el('input', {type: 'text', id: 'addr', 'data-first': '', autocomplete: 'off'}), mi = el('input', {type: 'text', id: 'mi', inputmode: 'decimal', maxlength: 4, style: 'width:60px;flex:none'}), st = el('p', {role: 'status', text: ' '});
		addr.value = near ? near.address : ''; mi.value = near ? near.miles : '';
		var find = function () {
			var a = addr.value.trim(), m = a.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/); if (!a) return Promise.resolve();
			var got = function (p) { at = p; st.textContent = p ? 'Geocoded as latitude= ' + p.lat + ', longitude= ' + p.lon : 'Unable to geocode. Check the address and try again'; };
			if (m) { got({lat: +m[1], lon: +m[2]}); return Promise.resolve(); }
			st.textContent = 'Looking...';
			return fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=us,pr,vi,gu,as,mp&q=' + encodeURIComponent(a)).then(function (r) { if (!r.ok) throw 0; return r.json(); })
				.then(function (r) { got(r[0] ? {lat: +(+r[0].lat).toFixed(6), lon: +(+r[0].lon).toFixed(6)} : null); }, function () {
					return ask('town', {text: a}).then(function (p) {
						at = p && {lat: p.lat, lon: p.lon};
						st.textContent = p ? 'The address service did not answer, so this is the middle of the ' + (p.plants === 1 ? 'one plant' : p.plants + ' plants') + ' there: latitude= ' + p.lat + ', longitude= ' + p.lon : 'The address service did not answer. Try a town and state, a ZIP code, or a latitude and longitude like 41.5, -81.7';
					});
				});
		};
		addr.addEventListener('input', function () { at = null; }); addr.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); find(); } });
		var body = [el('p', {style: 'font-size:16px', text: 'Find facilities in your neighborhood.'}), el('p', {class: 'note', text: '(Using the OpenStreetMap geocoder. The address you type is sent there to be looked up.)'}), el('label', {for: 'addr', text: 'Address:'}),
			el('div', {class: 'field'}, [addr, el('button', {type: 'button', class: 'push', style: 'min-width:48px', text: 'Go', onclick: find})]), st, el('div', {class: 'field'}, [el('label', {for: 'mi', text: 'Show facilities within'}), mi, 'miles'])];
		var check = function (d) {
			if (at && !(parseFloat(mi.value) > 0)) { st.textContent = "Please specify the distance in 'Miles' from the address."; mi.focus(); return false; }
			if (!at && addr.value.trim()) { find().then(function () { if (at) d.querySelector('.buttons button').click(); }); return false; }
			return true;
		};
		dialog('My Neighborhood', body, [{name: 'OK', check: check}, 'Cancel']).then(function (a) {
			if (a === 'OK' && at) near = {lat: at.lat, lon: at.lon, address: addr.value.trim(), miles: parseFloat(mi.value)}; else if (a === 'Cancel' || a === 'OK') near = null; else return;
			updateNear();
			if (near && $('sql').value.trim()) cmdRun(); else say(near ? 'My TRI Neighborhood is on. Press Build Query to choose what to see.' : 'My TRI Neighborhood is off.');
		});
	}
	function importList() {
		var pickEl = el('select', {'aria-label': 'Data Element'}, TRI.IMPORT.map(function (x) { return el('option', {text: x[0]}); })), sep = el('select', {'aria-label': 'Delimiter'}, ['Line', 'Comma', 'TAB'].map(function (x) { return el('option', {text: x}); })), area = el('textarea', {rows: 10, maxlength: 100000, 'aria-label': 'List to import', 'data-first': ''});
		dialog('Import Wizard', [el('p', {text: 'This wizard will import a list of values for the selected data element. Subsequent queries will be restricted to this list. Paste the list for import into the input box below. The default is one per line, Line-delimited. For Comma, or TAB-delimited, select the appropriate delimiter.'}),
			el('div', {class: 'field'}, ['Data Element:', pickEl, 'Delimiter:', sep]), area], ['Import', 'Cancel']).then(function (a) {
			var l = area.value.split({Line: /\r?\n/, Comma: ',', TAB: '\t'}[sep.value]).map(function (x) { return x.trim(); }).filter(Boolean);
			if (a !== 'Import' || !l.length) return;
			var s = TRI.IMPORT[pickEl.selectedIndex][1] + ' IN (' + l.map(function (x) { return "'" + x.replace(/'/g, "''") + "'"; }).join(',') + ')', w = $('where');
			w.value = w.value.trim() ? w.value + ' AND (' + s + ')' : s; buildSQL(); say(l.length + (l.length === 1 ? ' value' : ' values') + ' imported. Press Run Query.');
		});
	}
	function account(k) { accounting = accounting === k ? null : k; buildSQL(); say(accounting ? 'Every query now uses ' + accounting + ' accounting.' : 'TRI.NET picks gross or net accounting for each query.'); }
	function toggleSQL() { showSQL = !showSQL; $('sql').hidden = !showSQL; }
	function getData() { msg('Installed: ' + LABEL + '\n\nThis is the set of data that was saved with the program: every form for 2014, as of November 2015. The original could fetch the other years, back to 1987, from a server that is no longer there.', 'TRI.NET - Auto-Updater'); }
	function about() { msg('TRI.NET v1.2.2\nUsing Firebird .NET data provider v2.5\n\nU.S. EPA, 2011\nOffice of Environmental Information\n\nThat is what the original says. This web version was made from it in 2026, with his menus, his queries and his 2014 data, and SQLite in place of Firebird.', 'About TRI.Net'); }
	function help() {
		dialog('How to get around', [
			['Build Query', 'tick what to group by, what to add up and what to filter on. OK, then Run Query.'], ['Sort', 'click a heading. Click again to turn it around.'], ['Right-click', 'a cell or a heading for Drill Down, maps and more. By touch, press and hold.'],
			['Blue border', 'click or drag to select rows, for the map. By touch, tap one after the other.'], ['Ad Hoc', "a condition of your own, such as  city='BALTIMORE'  or  e3 > 1000  for more than 1,000 pounds into water."], ['Show SQL', 'in the Query menu, shows the query and lets you write your own. The table is tri2014.'],
			['Keys', 'arrows move in the table, Space selects a row, S sorts, Shift and F10 open the menu.']
		].map(function (x) { return el('p', {}, [el('b', {text: x[0] + ': '}), x[1]]); }));
	}

	/* ---- start ---- */
	$('run').addEventListener('click', cmdRun); $('build').addEventListener('click', openSelect); $('ok').addEventListener('click', selectOK);
	$('clear').addEventListener('click', newQuery);
	$('cancel').addEventListener('click', function () { if (before) { T.order.forEach(function (n) { T.lists[n].forEach(function (x) { x.on = !!before[n + '\t' + x.name.trim()]; }); }); modified = false; drawTree(); } closeSelect(); });
	$('select').addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); $('cancel').click(); } });
	$('where').addEventListener('input', function () { if (T) buildSQL(); }); $('where').addEventListener('keydown', function (e) { if (e.key === 'Enter') cmdRun(); });
	$('sql').addEventListener('input', function () { modified = false; });
	$('sql').addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); cmdRun(); } });
	$('data').append(el('option', {text: LABEL}));
	addEventListener('keydown', function (e) {
		if (document.querySelector('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
		var k = {F2: saveQuery, F3: openQuery, F4: openSelect, F9: mapIt, F10: toKML}[e.key]; if (k && T) { e.preventDefault(); closeMenu(); k(); }
	});
	updateHistory();
	var first = ask('start');
	fetch('data/tree.conf').then(function (r) { if (!r.ok) throw new Error('The menus could not be loaded.'); return r.text(); }).then(function (t) { T = TRI.loadTree(t); drawTree(); drawList(); return first; })
		.then(function () { say('Ready'); if (!iHistory && !$('sql').value && $('select').hidden && !document.querySelector('dialog[open]')) readQuery(EXAMPLES[0][2].join('\n'), EXAMPLES[0][0]); }).catch(function (e) { say('Ready'); msg(e.message); });
})();
