/* The thinking part of TRI.NET, carried over from the Windows program (version 1.2.3, November 2015).
   Same menus file, same rules for turning ticked boxes into SQL, same rules for net and gross accounting.
   No page and no database in here, so it can also run in Node, where it was checked against the original. */
(function (root) {
	'use strict';
	var ALL = 'Select All', G = 'GROUPING variables', D = 'DATA variables', F = 'FILTERING variables';

	// tree.conf: parent, name and SQL on each line. NULL as SQL makes a folder.
	function loadTree(text) {
		var t = {kids: {}, lists: {}, order: []};
		text.split(/\r?\n/).forEach(function (line) {
			var a = line.split('\t');
			if (a.length < 3) return;
			if (a[2] === 'NULL') { (t.kids[a[0]] = t.kids[a[0]] || []).push(a[1]); return; }
			if (!t.lists[a[0]]) { t.lists[a[0]] = [{on: false, name: ALL, sql: ''}]; t.order.push(a[0]); }
			t.lists[a[0]].push({on: false, name: a[1], sql: a[2]});
		});
		return t;
	}
	function picked(t, node) { return (t.lists[node] || []).filter(function (x) { return x.on && x.name !== ALL; }); }
	function dataPicked(t) { return [].concat.apply([], t.kids[D].map(function (n) { return picked(t, n); })); }
	function isIn(list, name) { return list.some(function (x) { return x.name.trim() === name; }); }
	function isGrouping(t, name) { return isIn(t.lists[G], name); }
	function isData(t, name) { return t.kids[D].some(function (n) { return isIn(t.lists[n] || [], name); }); }

	// Net accounting leaves out waste that one plant sends to another plant that reports it too.
	// It is used when off-site releases are asked for and nothing breaks them down by plant.
	// The names are the ones his program looks for, so the same queries give the same numbers.
	var NOT_NET = ['TRIF ID', 'Dcn', 'Parent', 'Parent DUNS', 'Name', 'Address', 'City', 'County', 'Zip', 'Fips',
		'Tract (Not updated for new facilities in RY09 through RY11)', 'Metro Area (Not updated for new facilities in RY09 through RY11)',
		'Watershed', 'School District (Not updated for new facilities in RY09 through RY11)', 'Tribal Land', 'Latitude', 'Longitude',
		'Agency', 'Sub Agency', 'FRS ID', 'RCRA ID'];
	function isNet(t, accounting) {
		if (accounting) return accounting === 'net';
		var net = picked(t, 'Releases').some(function (x) { return x.name.trim() === 'Total Releases' || x.name.trim() === 'Total Off-site Releases'; });
		if (picked(t, G).some(function (x) { return NOT_NET.indexOf(x.name) >= 0; })) net = false;
		['Industry', 'NAICS', 'Geography', 'Tribal'].forEach(function (n) { if (picked(t, n).length) net = false; });
		if (picked(t, 'Facility').some(function (x) { return x.name === 'Federal Facility ' || x.name === 'Facility in Tribal Land'; })) net = false;
		return net;
	}

	// Gives null when nothing is ticked, and the query is then left as it was.
	function buildSQL(t, o) {
		var groups = picked(t, G).map(function (x) { return x.sql; }), net = isNet(t, o.accounting);
		var cols = groups.concat(dataPicked(t).map(function (x) { return x.sql.indexOf('|') < 0 ? x.sql : x.sql.split('|')[net ? 1 : 0]; }));
		if (!cols.length) return null;
		var where = t.kids[F].map(function (n) {
			var and = n === 'Facility' || n === 'Chemical Group';
			return picked(t, n).map(function (x) { return x.sql; }).join(and ? ' AND ' : ' OR ');
		}).filter(Boolean).map(function (s) { return '(' + s + ')'; }).join(' AND ');
		if (o.where) where = where ? where + ' AND (' + o.where + ')' : o.where;
		return 'SELECT ' + cols.join(', ') + ' FROM ' + (o.table || 'tri2014') + (where ? ' WHERE ' + where : '') + (groups.length ? ' GROUP BY ' + groups.join(', ') : '');
	}
	// The headings that go with buildSQL's columns.
	function headings(t) {
		return picked(t, G).map(function (x) { return {name: x.name, data: false}; })
			.concat(dataPicked(t).map(function (x) { return {name: x.name.trim(), data: true}; }));
	}

	// His queries were written for Firebird. SQLite wants a few words put differently.
	function toSQLite(sql) {
		var limit = '';
		sql = sql.replace(/;\s*$/, '')
			.replace(/^(\s*select\s+)(?:first\s+(\d+)\s+)(?:skip\s+(\d+)\s+)?/i, function (m, s, n, k) { limit = ' LIMIT ' + n + (k ? ' OFFSET ' + k : ''); return s; })
			.replace(/substring\s*\(\s*([\w.]+)\s+from\s+(\d+)(?:\s+for\s+(\d+))?\s*\)/gi, function (m, a, b, c) { return 'substr(' + a + ',' + b + (c ? ',' + c : '') + ')'; })
			.replace(/([\w.]+)\s+(not\s+)?containing\s+('(?:[^']|'')*')/gi, function (m, a, n, s) { return '(instr(upper(' + a + '),upper(' + s + '))' + (n ? '=0)' : '>0)'); })
			.replace(/([\w.]+)\s+(not\s+)?starting\s+(?:with\s+)?('(?:[^']|'')*')/gi, function (m, a, n, s) { return '(substr(' + a + ',1,length(' + s + '))' + (n ? '<>' : '=') + s + ')'; });
		return sql + limit;
	}

	// My TRI Neighborhood: a circle in miles around a point, as a condition on the plants' latitude and longitude.
	function seven(x) { return Number(Math.fround(x).toPrecision(7)); }
	function circle(lat, lon, d) {
		var c = Math.cos(Math.PI / 180 * lat), r = d / 3963.19 * 180 / 3.14159;
		var a = '(p_lat-' + lat + ')', b = lon < 0 ? '(p_long+' + Math.abs(lon) + ')' : '(p_long-' + lon + ')';
		if (lat < 0) a = '(p_lat+' + Math.abs(lat) + ')';
		return '(' + a + '*' + a + ' + ' + seven(c * c) + '*' + b + '*' + b + ') <= ' + seven(r * r);
	}
	function miles(lat1, lon1, lat2, lon2) {
		var k = Math.PI / 180;
		return Math.acos(Math.min(1, Math.sin(lat1 * k) * Math.sin(lat2 * k) + Math.cos(lat1 * k) * Math.cos(lat2 * k) * Math.cos((lon2 - lon1) * k))) * 3963.19;
	}

	// Drill Down and Import: the menu's words, the column, and the heading to tick.
	var DRILL = [['Chemical', 'chemical', 'Chemical'], ['Industry', 'iname', 'TRI Industry'], ['NAICS', 'nname', 'TRI NAICS'], ['Form', null, 'DCN'], ['Facility', 'tri', 'TRIF ID'],
		['City', 'city', 'City'], ['Zip', 'zip', 'Zip'], ['County', 'county', 'County'], ['State', 'state', 'State'], ['Region', 'region', 'EPA Region'], ['Tract', 'tract', 'Tract'],
		['Metro Area', 'msa', 'Metro Area'], ['WaterShed', 'hucs', 'Watershed'], ['Tribal Land', 'tribal_name', 'Tribal Land'], ['Parent', 'parent', 'Parent'], ['Parent DUNS', 'pduns', 'Parent DUNS']];
	var IMPORT = [['TRIF ID', 'tri'], ['DCN', 'dcn'], ['CAS Number', 'cas'], ['Industry 3,4-digit', 'icode'], ['NAICS 6-digit', 'ncode'], ['Parent', 'parent'], ['Name', 'name'], ['Address', 'address'], ['City', 'city'],
		['County', 'county'], ['State', 'state'], ['State Postal Code', 'spc'], ['Zip', 'zip'], ['EPA Region', 'region'], ['Fips', 'fips'], ['Tract', 'tract'], ['Agency', 'agency'], ['Sub Agency', 'subagency'], ['Year', 'ryear']];
	// Some headings end in a note such as "(Not updated for new facilities in RY14)".
	function plain(name) { return name.replace(/\s*\(Not updated.*$/, '').trim(); }

	// Trend Analysis and Change Analysis: one column for each year, and what changed between them.
	function byYear(cols, rows, c, change) {
		var y = cols.findIndex(function (x) { return x.name === 'Year'; });
		if (y < 0) return null;
		var keys = [], seen = {}, years = [], val = {};
		rows.forEach(function (r) {
			var k = r.slice(0, y).join('\t'), yr = r[y];
			if (!(k in seen)) { seen[k] = 1; keys.push([k, r.slice(0, y)]); }
			if (years.indexOf(yr) < 0) years.push(yr);
			val[yr + '\n' + k] = r[c];
		});
		years.sort();
		var name = cols[c].name, out = cols.slice(0, y);
		years.forEach(function (yr, i) {
			out.push({name: yr + ' ' + name, data: true});
			if (change && i < years.length - 1) out.push({name: yr + '-' + years[i + 1] + ' Change', data: true}, {name: yr + '-' + years[i + 1] + ' % Change', data: true, percent: true});
		});
		return {cols: out, rows: keys.map(function (k) {
			var r = k[1].slice();
			years.forEach(function (yr, i) {
				var a = val[yr + '\n' + k[0]]; r.push(a === undefined ? null : a);
				if (!change || i === years.length - 1) return;
				var b = val[years[i + 1] + '\n' + k[0]], ok = a != null && b != null;
				r.push(ok ? b - a : null, ok && a !== 0 ? (b - a) / a : null);
			});
			return r;
		})};
	}

	root.TRI = {ALL: ALL, G: G, D: D, F: F, loadTree: loadTree, picked: picked, dataPicked: dataPicked, isGrouping: isGrouping, isData: isData, isNet: isNet, buildSQL: buildSQL,
		headings: headings, toSQLite: toSQLite, circle: circle, miles: miles, DRILL: DRILL, IMPORT: IMPORT, plain: plain, byYear: byYear};
})(typeof module === 'object' ? module.exports : self);
