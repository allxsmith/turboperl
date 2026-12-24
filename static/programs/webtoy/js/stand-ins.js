/* Stand-ins that let his 2012 page run in a browser of today. The page itself is his.
   1. window.openDatabase: the same calls now go to SQLite compiled for the web.
   2. jstree: a few lines doing the one thing the page uses it for, a tree you can click.
   3. dataTable: translates one option (fnRender) for newer DataTables.
   4. setTimeout: he passed code as text, and this keeps that working under a strict site policy. The three forms he used are handled here. */
(function ($) {
	var ready = null, queue = [];

	function build(SQL) {
		var d = new SQL.Database();
		d.run('CREATE TABLE fac(id INTEGER PRIMARY KEY, trifid, name, city, fips5, county, state);' +
			'CREATE TABLE chem(id INTEGER PRIMARY KEY, chemical); CREATE TABLE ind(id INTEGER PRIMARY KEY, industry);' +
			'CREATE TABLE form(f, c, i, bits, air, water, land, longform); BEGIN');
		function fill(sql, rows) { var s = d.prepare(sql); rows.forEach(function (r) { s.run(r); }); s.free(); }
		fill('INSERT INTO fac VALUES(?,?,?,?,?,?,?)', tri.map(function (t, i) {
			return [i, t[0], t[1], t[2], t[3], fips2county[t[3]], fips2state[t[3].substr(0, 2)]];
		}));
		fill('INSERT INTO chem VALUES(?,?)', arrayChemical.map(function (t, i) { return [i, t]; }));
		fill('INSERT INTO ind VALUES(?,?)', arrayIndustry.map(function (t, i) { return [i, t]; }));
		fill('INSERT INTO form VALUES(?,?,?,?,?,?,?,?)', forms);
		// the one table his page asks for
		d.run('COMMIT; CREATE VIEW tri2010 AS SELECT trifid, name, city, county, state, fips5, chemical, industry, bits, longform,' +
			' air, water, land, air+water+land AS total FROM form JOIN fac ON fac.id=f JOIN chem ON chem.id=c JOIN ind ON ind.id=i');
		return d;
	}

	function exec(tx, sql, args, ok, bad) {
		var rows = [];
		try {
			// SQLite wants AND for &&, and 'text' for "text"
			sql = sql.replace(/\) && \(/g, ') AND (').replace(/=="([^"]*)"/g, function (m, t) { return "=='" + t.replace(/'/g, "''") + "'"; });
			var s = ready.prepare(sql);
			while (s.step()) rows.push(s.getAsObject());
			s.free();
		} catch (e) { if (bad) bad(tx, e); return; }
		ok(tx, {rows: {length: rows.length, item: function (i) { return rows[i]; }}});
	}

	window.openDatabase = function () {
		$('#chemicalData').html('<p style="padding:20px">Building the database in your browser. This takes a few seconds.</p>');
		initSqlJs({wasmBinary: Uint8Array.from(atob(SQL_WASM), function (c) { return c.charCodeAt(0); })}).then(function (SQL) {
			setTimeout(function () {
				ready = build(SQL);
				queue.splice(0).forEach(function (f) { f(); });
			}, 30);
		}, function () { $('#chemicalData').text('This browser could not start the database.'); });
		return {transaction: function (work) {
			var run = function () { var tx = {executeSql: function (q, a, ok, bad) { exec(tx, q, a, ok, bad); }}; work(tx); };
			if (ready) run(); else queue.push(run);
		}};
	};

	$.fn.jstree = function (o) {
		var tree = this, first = o.ui.initially_select[0];
		function pick(li) {
			tree.find('a').css('font-weight', '');
			li.children('a').css('font-weight', 'bold');
			tree.trigger('select_node.jstree', [{rslt: {obj: li}}]);
		}
		tree.on('click', 'a', function () { pick($(this).parent()); });
		setTimeout(function () { pick(tree.find('li').filter(function () { return this.id === first; })); }, 0);
		return tree;
	};

	var dataTable = $.fn.dataTable;
	var wrapped = function (o) {
		$.each((o && o.aoColumnDefs) || [], function (i, def) {
			var draw = def.fnRender;
			if (!draw) return;
			delete def.fnRender; delete def.bUseRendered; def.sType = 'num';
			def.mRender = function (v, type) { return type === 'display' ? draw({aData: [v], iDataColumn: 0}) : parseFloat(v); };
		});
		return dataTable.apply(this, arguments);
	};
	$.extend(wrapped, dataTable);
	$.fn.dataTable = wrapped;

	var later = window.setTimeout;
	window.setTimeout = function (job, ms) {
		if (typeof job !== 'string') return later.apply(window, arguments);
		var call = /^(\w+)\('(\w+)'(?:,(\d+))?\)$/.exec(job);
		var label = /^document\.getElementById\('(\w+)'\)\.innerHTML = '([^']*)'$/.exec(job);
		return later(function () {
			if (call) window[call[1]](call[2], call[3] && +call[3]);
			if (label) document.getElementById(label[1]).innerHTML = label[2];
		}, ms);
	};
})(jQuery);
