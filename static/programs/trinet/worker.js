/* The Data Engine: SQLite with his 2014 table, in a thread of its own so the page never freezes.
   The table comes in parts. Waste quantities and hazard scores are fetched the first time a query needs them. */
importScripts('lib/sql-wasm.js', 'engine.js', 'views.js');
var SQL, db, have = {}, parts = {};

// The page does the fetching, because some browsers do not let a worker reach the network.
var coming = {};
function get(file) { return new Promise(function (ok, bad) { coming[file] = [ok, bad]; postMessage({want: file}); }); }
async function fetchPart(name) {
	var bytes = new Uint8Array(await get('data/' + name + '.bin'));
	if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes;
	if (typeof DecompressionStream === 'undefined') throw new Error('This browser is too old to unpack the data. A version from 2023 or later will do.');
	// gzip keeps the full size in its last four bytes
	var out = new Uint8Array(new DataView(bytes.buffer).getUint32(bytes.length - 4, true)), at = 0;
	var gz = new DecompressionStream('gzip'), writer = gz.writable.getWriter(), reader = gz.readable.getReader(), r;
	writer.write(bytes).catch(function () {}); writer.close().catch(function () {});
	while (!(r = await reader.read()).done) { out.set(r.value, at); at += r.value.length; }
	return out;
}
async function start() {
	var both = await Promise.all([get('lib/sql-wasm.wasm').then(function (b) { return initSqlJs({wasmBinary: b}); }), fetchPart('core')]);
	SQL = both[0]; db = new SQL.Database(both[1]);
	db.run('PRAGMA case_sensitive_like=ON; PRAGMA temp_store=MEMORY');
	view();
}
function view() {
	var need = ['waste', 'hazard'].filter(function (p) { return have[p]; }).join('+');
	db.run('DROP VIEW IF EXISTS temp.tri2014; CREATE TEMP VIEW tri2014 AS ' + TRI_VIEWS[need]);
}
async function add(p) {
	if (have[p]) return;
	parts[p] = new SQL.Database(await fetchPart(p));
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
	start: function () { ready = ready || start().catch(function (e) { ready = null; throw e; }); return ready; },
	query: async function (m) {
		await jobs.start();
		for (var p in TRI_PARTS) {
			var word = new RegExp('\\b(' + TRI_PARTS[p].join('|') + ')\\b|(select|,)\\s*\\*', 'i');
			if (word.test(m.sql.replace(/'(?:[^']|'')*'/g, ''))) await add(p);
		}
		if (!/^\s*(select|with)\b/i.test(m.sql)) throw new Error('Only SELECT queries can be run.');
		return rows(TRI.toSQLite(m.sql));
	},
	// what the map file says about these plants, or the table's own latitude and longitude for the newer ones
	places: async function (m) {
		await jobs.start(); await add('map');
		db.run('CREATE TEMP TABLE IF NOT EXISTS pick(tri TEXT PRIMARY KEY); DELETE FROM pick; BEGIN');
		var s = db.prepare('INSERT OR IGNORE INTO pick VALUES(?)');
		m.list.forEach(function (t) { s.run([t]); });
		s.free(); db.run('COMMIT');
		return rows('SELECT fac.tri, coalesce(geo.lat,fac.p_lat) AS lat, coalesce(geo.long,fac.p_long) AS lon, coalesce(geo.name,fac.name) AS name, coalesce(geo.address,fac.address) AS address,' +
			' coalesce(geo.place,fac.city||\', \'||fac.spc||\', \'||fac.zip) AS place, geo.ej1, geo.ej3, fac.frs FROM pick JOIN fac ON fac.tri=pick.tri LEFT JOIN geo ON geo.fac=fac.id' +
			' WHERE coalesce(geo.lat,fac.p_lat) IS NOT NULL ORDER BY 4,1');
	},
	// the middle of the plants in a town or ZIP code, for when the address service is out of reach
	town: async function (m) {
		await jobs.start();
		var t = m.text.trim(), z = t.match(/^(\d{5})(?:-\d{4})?$/), c = t.match(/^(.*\S)[\s]*,\s*(.+?)(?:\s+\d{5}(?:-\d{4})?)?$/);
		if (!z && !c) return null;
		var r = rows('SELECT avg(p_lat), avg(p_long), count(*) FROM fac WHERE p_lat IS NOT NULL AND ' + (z ? 'substr(zip,1,5)=?' : 'upper(city)=upper(?1) AND (spc=upper(?2) OR upper(state)=upper(?2))'), z ? [z[1]] : [c[1].replace(/^.*,\s*/, ''), c[2]]).rows[0];
		return r[2] ? {lat: +r[0].toFixed(6), lon: +r[1].toFixed(6), plants: r[2]} : null;
	},
	facility: async function (m) { await jobs.start(); return rows('SELECT frs, name FROM fac WHERE tri=?', [m.tri]); }
};
onmessage = function (e) {
	var m = e.data;
	if (m.file) { var c = coming[m.file]; delete coming[m.file]; if (m.error) c[1](new Error(m.error)); else c[0](m.data); return; }
	Promise.resolve().then(function () { return jobs[m.job](m); })
		.then(function (r) { postMessage({id: m.id, ok: true, result: r}); }, function (err) { postMessage({id: m.id, ok: false, error: String(err && err.message || err)}); });
};
