/* The Data Engine: SQLite with his 2014 table, in a thread of its own so the page never freezes.
   The table comes in parts. Waste quantities and hazard scores are fetched the first time a query needs them. */
importScripts('lib/sql-wasm.js', 'engine.js', 'views.js');
var SQL, db, have = {}, parts = {};

async function fetchPart(name, tell) {
	var res = await fetch('data/' + name + '.bin');
	if (!res.ok) throw new Error('The data could not be loaded (' + res.status + '). Please try again.');
	var total = +res.headers.get('content-length') || 0, got = 0, chunks = [], reader = res.body.getReader();
	for (;;) {
		var r = await reader.read();
		if (r.done) break;
		chunks.push(r.value); got += r.value.length;
		if (tell) tell(got, total);
	}
	var blob = new Blob(chunks), head = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
	if (head[0] === 0x1f && head[1] === 0x8b) {
		if (typeof DecompressionStream === 'undefined') throw new Error('This browser is too old to unpack the data. A version from 2023 or later will do.');
		blob = await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).blob();
	}
	return new Uint8Array(await blob.arrayBuffer());
}
async function start(tell) {
	var both = await Promise.all([initSqlJs({locateFile: function (f) { return 'lib/' + f; }}), fetchPart('core', tell)]);
	SQL = both[0]; db = new SQL.Database(both[1]);
	db.run('PRAGMA case_sensitive_like=ON; PRAGMA temp_store=MEMORY');
	view();
}
function view() {
	var need = ['waste', 'hazard'].filter(function (p) { return have[p]; }).join('+');
	db.run('DROP VIEW IF EXISTS temp.tri2014; CREATE TEMP VIEW tri2014 AS ' + TRI_VIEWS[need]);
}
async function add(p, tell) {
	if (have[p]) return;
	parts[p] = new SQL.Database(await fetchPart(p, tell));
	db.run('ATTACH ' + "'" + parts[p].filename + "' AS " + p + '_part');
	have[p] = true;
	if (TRI_PARTS[p]) view();
}
function rows(sql, bind) {
	var s = db.prepare(sql), out = [];
	try {
		if (bind) s.bind(bind);
		while (s.step()) out.push(s.get());
		return {cols: s.getColumnNames(), rows: out};
	} finally { s.free(); }
}
var ready;
var jobs = {
	start: function (m, tell) { ready = ready || start(tell); return ready; },
	query: async function (m, tell) {
		await ready;
		for (var p in TRI_PARTS) {
			var word = new RegExp('\\b(' + TRI_PARTS[p].join('|') + ')\\b', 'i');
			if (word.test(m.sql.replace(/'(?:[^']|'')*'/g, ''))) await add(p, tell);
		}
		if (!/^\s*(select|with)\b/i.test(m.sql)) throw new Error('Only SELECT queries can be run.');
		return rows(TRI.toSQLite(m.sql));
	},
	// what the map file says about these plants, or the table's own latitude and longitude for the newer ones
	places: async function (m, tell) {
		await ready; await add('map', tell);
		db.run('CREATE TEMP TABLE IF NOT EXISTS pick(tri TEXT PRIMARY KEY); DELETE FROM pick; BEGIN');
		var s = db.prepare('INSERT OR IGNORE INTO pick VALUES(?)');
		m.list.forEach(function (t) { s.run([t]); });
		s.free(); db.run('COMMIT');
		return rows('SELECT fac.tri, coalesce(geo.lat,fac.p_lat) AS lat, coalesce(geo.long,fac.p_long) AS lon, coalesce(geo.name,fac.name) AS name, coalesce(geo.address,fac.address) AS address,' +
			' coalesce(geo.place,fac.city||\', \'||fac.spc||\', \'||fac.zip) AS place, geo.ej1, geo.ej3, fac.frs FROM pick JOIN fac ON fac.tri=pick.tri LEFT JOIN geo ON geo.fac=fac.id' +
			' WHERE coalesce(geo.lat,fac.p_lat) IS NOT NULL ORDER BY 4,1');
	},
	facility: async function (m) { await ready; return rows('SELECT frs, name FROM fac WHERE tri=?', [m.tri]); }
};
onmessage = function (e) {
	var m = e.data;
	Promise.resolve().then(function () { return jobs[m.job](m, function (got, total) { postMessage({id: m.id, got: got, total: total}); }); })
		.then(function (r) { postMessage({id: m.id, ok: true, result: r}); }, function (err) { postMessage({id: m.id, ok: false, error: String(err && err.message || err)}); });
};
