/* TRI.NET Mapping Results. His map page (2014) was built on ArcGIS and a paid chart library; this does the same with Leaflet and a few lines of SVG.
   The pins, colors, buffers, wording and the arithmetic behind the pies are his. */
(function () {
	'use strict';
	var BLUE = '#2b83ba', RIM = '#1a608d', RED = '#d7191c';
	var PIN = 'M14.597,29.445c-0.057-0.591,1.959-5.648-5.644-13.092c-1.644-1.61-4.715-4.281-4.715-7.208c0-4.553,4.856-8.243,10.846-8.243h-0.171c5.989,0,10.847,3.69,10.847,8.243c0,2.926-3.072,5.599-4.717,7.208c-7.603,7.443-5.587,12.501-5.644,13.092H14.597z';
	var COLORS = ['#d7191c', '#fdae61', '#ffffbf', '#abd9e9', '#2c7bb6'];
	var MANY = 300, SHOWN = 500;

	function el(tag, attrs, kids) {
		var e = document.createElement(tag);
		for (var k in attrs || {}) { if (k === 'text') e.textContent = attrs[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]); else if (attrs[k] != null) e.setAttribute(k, attrs[k]); }
		(kids || []).forEach(function (c) { if (c != null) e.append(c); });
		return e;
	}

	// ej1 and ej3: shares of the people living within 1 and 3 miles, ten numbers each
	function pieData(ej, kind) {
		if (!ej) return null;
		var v = ej.split(',').map(function (x) { return x === '' ? NaN : x / 10000; });
		var two = function (name, i) { return [[name, v[i], RED], ['Other', 1 - v[i], '#000']]; };
		var rest = function (names, from) {
			var l = names.slice(0, -1).map(function (n, i) { return [n, v[from + i], COLORS[i]]; });
			l.push([names[names.length - 1], Math.max(0, 1 - l.reduce(function (s, x) { return s + x[1]; }, 0)), COLORS[l.length]]);
			return l;
		};
		var d = {Minority: function () { return two('Minority', 0); }, Poverty: function () { return two('Poverty', 1); }, Hispanic: function () { return two('Hispanic', 2); },
			Income: function () { return rest(['< $15k', '$15k-$25k', '$25k-$50k', '$50k-$75k', '> $75k'], 6); }, Race: function () { return rest(['White', 'Black', 'Asian', 'Other'], 3); }}[kind]();
		return d.some(function (x) { return isNaN(x[1]); }) ? null : d;
	}
	function pie(ej, kind) {
		var d = pieData(ej, kind), fig = el('figure', {class: 'pie'}, [el('figcaption', {text: kind})]);
		if (!d) { fig.append(el('p', {text: 'No Data Available'})); return fig; }
		var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), at = 0;
		svg.setAttribute('viewBox', '-52 -52 104 104'); svg.setAttribute('width', '120'); svg.style.cssText = 'display:block;margin:auto'; svg.setAttribute('aria-hidden', 'true');
		d.forEach(function (x) {
			if (x[1] <= 0) return;
			var p = document.createElementNS(ns, x[1] > 0.9999 ? 'circle' : 'path'), a = at * 2 * Math.PI, b = (at += x[1]) * 2 * Math.PI;
			if (x[1] > 0.9999) p.setAttribute('r', 50);
			else p.setAttribute('d', 'M0,0L' + [50 * Math.sin(a), -50 * Math.cos(a)] + 'A50,50,0,' + (x[1] > 0.5 ? 1 : 0) + ',1,' + [50 * Math.sin(b), -50 * Math.cos(b)] + 'Z');
			p.setAttribute('fill', x[2]); p.setAttribute('stroke', '#666'); p.setAttribute('stroke-width', '.5'); svg.append(p);
		});
		fig.append(svg, el('ul', {}, d.map(function (x) { return el('li', {}, [el('i', {style: 'background:' + x[2]}), x[0] + ' ' + (x[1] * 100).toFixed(1) + '%']); })));
		return fig;
	}
	var KINDS = ['Minority', 'Poverty', 'Hispanic', 'Income', 'Race'];
	function demographics(m) {
		return el('div', {}, [1, 3].map(function (r) {
			return el('div', {}, [el('p', {}, [el('b', {text: 'Environmental Justice Demographics ' + r + ' Mile Radius'})]), el('div', {class: 'pies'}, KINDS.map(function (k) { return pie(m['ej' + r], k); }))]);
		}));
	}

	// places: [{tri, lat, lon, name, address, place, ej1, ej3, url}], near: {lat, lon, miles, address} or null
	function showMap(places, near, options) {
		options = options || {};
		var box = el('div', {class: 'mapdiv'}), list = el('ol', {role: 'list'}), bases = el('div', {class: 'bases'}), radius = el('div', {class: 'radius', hidden: ''}), table = el('div', {class: 'maptable'});
		var dlg = el('dialog', {class: 'map', 'aria-label': 'TRI.NET Mapping Results'}), map;
		var head = near ? 'TRI Facilities within ' + near.miles + ' miles of "' + near.address + '" - Latitude: ' + near.lat + ', Longitude: ' + near.lon : places.length.toLocaleString('en-US') + (places.length === 1 ? ' facility' : ' facilities');
		var ej = function (r) { return el('span', {}, [el('b', {text: 'EJ ' + r + ' Mile: '}), el('button', {type: 'button', class: 'link', text: 'Buffer', onclick: function () { buffers(places, r); }})]); };
		dlg.append(el('h2', {text: 'TRI Mapping'}), el('div', {class: 'body'}, [el('button', {type: 'button', class: 'push', style: 'float:right', text: 'Close', onclick: function () { dlg.close(); }}),
			el('img', {class: 'logo', src: 'img/logo.png', alt: ''}), el('h3', {text: 'TRI.NET Mapping Results'}), el('p', {text: head}),
			el('div', {class: 'mapbox'}, [box, el('div', {class: 'mapnav'}, [list, bases])]),
			el('div', {class: 'legend'}, [ej(1), ej(3), el('button', {type: 'button', class: 'push', text: 'Clear All', onclick: clear}), radius]), table]));
		document.body.append(dlg);
		dlg.addEventListener('close', function () { map.remove(); dlg.remove(); });
		dlg.showModal();

		var osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'});
		var sat = L.tileLayer('https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}', {maxZoom: 19, maxNativeZoom: 16, attribution: 'Imagery: U.S. Geological Survey'});
		map = L.map(box, {layers: [options.satellite ? sat : osm], preferCanvas: true});
		map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
		[['Satellite', sat, osm], ['Standard', osm, sat]].forEach(function (b) {
			bases.append(el('button', {type: 'button', text: b[0], 'aria-pressed': String(map.hasLayer(b[1])), onclick: function () {
				map.removeLayer(b[2]); map.addLayer(b[1]);
				bases.childNodes.forEach(function (x) { x.setAttribute('aria-pressed', String(x === this)); }, this);
			}}));
		});
		var bounds = L.latLngBounds(places.map(function (p) { return [p.lat, p.lon]; }));
		if (near) {
			var ring = L.circle([near.lat, near.lon], {radius: near.miles * 1609.344, color: RIM, weight: 1, fillColor: '#00f', fillOpacity: 0.12, interactive: false}).addTo(map);
			bounds.extend(ring.getBounds());
		}
		if (options.satellite) map.setView(bounds.getCenter(), 16); else map.fitBounds(bounds.pad(0.15), {maxZoom: 15});
		var Home = L.Control.extend({options: {position: 'topleft'}, onAdd: function () {
			var d = el('div', {class: 'leaflet-bar'}, [el('a', {href: '#', role: 'button', title: 'Default extent', 'aria-label': 'Default extent', text: '\u2302'})]);
			L.DomEvent.on(d, 'click', function (e) { L.DomEvent.stop(e); map.fitBounds(bounds.pad(0.15), {maxZoom: 15}); });
			return d;
		}});
		map.addControl(new Home());

		var circles = L.layerGroup().addTo(map);
		function clear() { circles.clearLayers(); radius.hidden = true; map.closePopup(); }
		function buffers(which, r) {
			clear();
			which.forEach(function (p) { L.circle([p.lat, p.lon], {radius: r * 1609.344, stroke: false, fillColor: 'rgb(105,137,158)', fillOpacity: 0.45, interactive: false}).addTo(circles); });
			radius.textContent = r + ' Mile Radius'; radius.hidden = false;
		}
		function name(p) { return p.url ? el('a', {href: p.url, target: '_blank', rel: 'noopener', text: p.name.toUpperCase()}) : document.createTextNode(p.name.toUpperCase()); }
		function popup(p) {
			var chart = el('div');
			return el('div', {}, [el('p', {}, [name(p)]), el('p', {text: p.address + ', ' + p.place}), el('p', {text: 'TRI ID= ' + p.tri}), el('p', {text: 'Latitude ' + p.lat + '\u00a0 Longitude ' + p.lon}), chart].concat([1, 3].map(function (r) {
				return el('p', {}, [el('b', {text: 'EJ Mile ' + r + ': '}), el('button', {type: 'button', class: 'link', text: 'Buffer', onclick: function () { buffers([p], r); }})].concat(KINDS.map(function (k) {
					return el('button', {type: 'button', class: 'link', text: k, onclick: function () { chart.replaceChildren(el('p', {text: r + ' Mile Radius'}), pie(p['ej' + r], k)); at.update(); }});
				})));
			})));
		}
		var at;
		function open(p) { at = L.popup({maxWidth: Math.min(300, box.clientWidth - 70), minWidth: 50, maxHeight: Math.min(300, box.clientHeight - 84), offset: [0, places.length > MANY ? 0 : -30]}).setLatLng([p.lat, p.lon]).setContent(popup(p)).openOn(map); }
		places.forEach(function (p, i) {
			if (places.length > MANY) {
				L.circleMarker([p.lat, p.lon], {radius: 5, color: RIM, weight: 1, fillColor: BLUE, fillOpacity: 0.9}).on('click', function () { open(p); }).addTo(map);
				return;
			}
			var html = '<svg width="34" height="40" viewBox="4 0 22 30"><path d="' + PIN + '"/><text x="14.9" y="13"' + (i > 98 ? ' font-size="9"' : '') + ' style="font-size:' + (i > 98 ? 8 : 9) + 'px">' + (i + 1) + '</text></svg>';
			L.marker([p.lat, p.lon], {icon: L.divIcon({className: 'pin', html: html, iconSize: [34, 40], iconAnchor: [17, 39]}), title: p.name, alt: (i + 1) + ' ' + p.name}).on('click', function () { open(p); }).addTo(map);
		});
		var few = places.slice(0, SHOWN);
		few.forEach(function (p) { list.append(el('li', {}, [el('button', {type: 'button', class: 'link', text: p.name.toUpperCase(), onclick: function () { map.panTo([p.lat, p.lon], {animate: false}); open(p); }})])); });
		var body = el('tbody', {}, few.map(function (p, i) {
			var row = el('tr', {}, [el('td', {text: i + 1}), el('td', {}, [name(p)]), el('td', {text: p.address + ', ' + p.place}), el('td', {text: p.tri}), el('td', {text: p.lat}), el('td', {text: p.lon}),
				el('td', {}, [el('button', {type: 'button', class: 'link', 'aria-expanded': 'false', text: 'Show', onclick: function () {
					var openNow = this.getAttribute('aria-expanded') === 'true';
					this.setAttribute('aria-expanded', String(!openNow)); this.textContent = openNow ? 'Show' : 'Hide';
					if (openNow) row.nextSibling.remove(); else row.after(el('tr', {}, [el('td', {colspan: 7}, [demographics(p)])]));
				}})])]);
			return row;
		}));
		table.append(el('table', {}, [el('thead', {}, [el('tr', {}, ['', 'Facility Name', 'Address', 'TRI ID', 'Latitude', 'Longitude', 'EJ'].map(function (h) { return el('th', {scope: 'col', text: h}); }))]), body]));
		if (places.length > SHOWN) table.append(el('p', {text: 'The map shows all ' + places.length.toLocaleString('en-US') + ' facilities. The lists show the first ' + SHOWN + '.'}));
		if (options.satellite) open(places[0]);
		return dlg;
	}
	window.TRIMAP = {show: showMap, demographics: demographics, el: el};
})();
