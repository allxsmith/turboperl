// Stands in for the Google Maps parts his program uses, so his own code runs without a Google key.
// The street map is OpenStreetMap, shown with Leaflet. Zip codes, counties and states come from
// the U.S. Census Bureau's map service. Street addresses and towns come from the Census Bureau and OpenStreetMap.
var google = {maps: {}};
(function (g) {
   var census = 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/';
   var ZIPS = census + 'PUMA_TAD_TAZ_UGA_ZCTA/MapServer/7/query?f=json&returnGeometry=false';
   var COUNTIES = census + 'State_County/MapServer/1/query?f=json&returnGeometry=false';
   var COUNTIES2020 = COUNTIES.replace('/1/', '/55/');   // Connecticut traded its counties for planning regions in 2022
   var states = {'01':'AL,Alabama','02':'AK,Alaska','04':'AZ,Arizona','05':'AR,Arkansas','06':'CA,California','08':'CO,Colorado',
      '09':'CT,Connecticut','10':'DE,Delaware','11':'DC,District of Columbia','12':'FL,Florida','13':'GA,Georgia','15':'HI,Hawaii',
      '16':'ID,Idaho','17':'IL,Illinois','18':'IN,Indiana','19':'IA,Iowa','20':'KS,Kansas','21':'KY,Kentucky','22':'LA,Louisiana',
      '23':'ME,Maine','24':'MD,Maryland','25':'MA,Massachusetts','26':'MI,Michigan','27':'MN,Minnesota','28':'MS,Mississippi',
      '29':'MO,Missouri','30':'MT,Montana','31':'NE,Nebraska','32':'NV,Nevada','33':'NH,New Hampshire','34':'NJ,New Jersey',
      '35':'NM,New Mexico','36':'NY,New York','37':'NC,North Carolina','38':'ND,North Dakota','39':'OH,Ohio','40':'OK,Oklahoma',
      '41':'OR,Oregon','42':'PA,Pennsylvania','44':'RI,Rhode Island','45':'SC,South Carolina','46':'SD,South Dakota','47':'TN,Tennessee',
      '48':'TX,Texas','49':'UT,Utah','50':'VT,Vermont','51':'VA,Virginia','53':'WA,Washington','54':'WV,West Virginia',
      '55':'WI,Wisconsin','56':'WY,Wyoming','72':'PR,Puerto Rico'};

   g.GeocoderStatus = {OK: 'OK', ZERO_RESULTS: 'ZERO_RESULTS', ERROR: 'ERROR'};
   g.MapTypeId = {ROADMAP: 'roadmap'};
   g.LatLng = function (lat, lng) { this.lat = function () { return lat; }; this.lng = function () { return lng; }; };
   g.Size = function (w, h) { this.width = w; this.height = h; };

   g.ImageMapType = function (opts) {
      var Layer = L.TileLayer.extend({getTileUrl: function (c) { return opts.getTileUrl({x: c.x, y: c.y}, c.z) || L.Util.emptyImageUrl; }});
      this.layer = new Layer('', {opacity: opts.opacity, errorTileUrl: L.Util.emptyImageUrl,
         attribution: 'Zip layer &copy; turboperl'});
   };
   g.ImageMapType.prototype.set = function (name, value) { if (name == 'opacity') this.layer.setOpacity(value); };

   g.Map = function (el, o) {
      var m = this.m = L.map(el, {minZoom: o.minZoom, maxZoom: o.maxZoom}).setView([o.center.lat(), o.center.lng()], o.zoom);
      m.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
         attribution: 'Map &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(m);
      this.overlayMapTypes = {push: function (t) { t.layer.addTo(m); }};
      window.addEventListener('resize', function () { m.invalidateSize(); });
   };
   g.Map.prototype.getZoom = function () { return this.m.getZoom(); };
   g.Map.prototype.setZoom = function (z) { this.m.setZoom(z); };
   g.Map.prototype.setCenter = function (p) { this.m.setView([p.lat(), p.lng()], this.m.getZoom(), {animate: false}); };

   g.Polyline = function (o) {
      L.polyline(o.path.map(function (p) { return [p.lat(), p.lng()]; }),
         {color: o.strokeColor, weight: o.strokeWeight, opacity: o.strokeOpacity}).addTo(o.map.m);
   };

   g.event = {
      addListener: function (map, name, fn) {
         map.m.on(name == 'zoom_changed' ? 'zoomend' : name, function (e) {
            fn(e.latlng ? {latLng: new g.LatLng(e.latlng.lat, e.latlng.wrap().lng)} : e);
         });
      },
      addDomListener: function (el, name, fn) { el.addEventListener(name, fn); }
   };

   // his Alaska file uses the names Google gave
   function alaska(name) {
      if (/^(Chugach|Copper River|Prince of Wales)/.test(name)) return name;
      if (/^Wrangell/.test(name)) return 'City and Borough of Wrangell';
      if (/^Kusilvak/.test(name)) return 'Wade Hampton';
      return name.replace(/ (City and Borough|Borough|Municipality|Census Area)$/, '');
   }
   function get(url) { return fetch(url).then(function (r) { if (!r.ok) throw r.status; return r.json(); }); }
   function first(j) { return j.features && j.features[0] && j.features[0].attributes; }
   function found(lat, lng, parts) { return [{geometry: {location: new g.LatLng(+lat, +lng)}, address_components: parts || []}]; }

   // a town or anything else: OpenStreetMap first, then the census list of towns
   function search(text) {
      return get('https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=us&limit=1&q=' + encodeURIComponent(text))
         .then(function (j) { return j[0] && found(j[0].lat, j[0].lon); }, function () { return null; })
         .then(function (r) { return r || town(text); });
   }
   function town(text) {
      var a, fips;
      for (var k in states) {
         var m = text.match(new RegExp('^\\s*(.+?)[,\\s]+(' + states[k].replace(',', '|') + ')\\s*$', 'i'));
         if (m && (!a || m[1].length < a.length)) { a = m[1]; fips = k; }   // the longest state name wins
      }
      if (!fips) return null;
      var where = "UPPER(BASENAME)='" + a.toUpperCase().replace(/'/g, "''") + "' AND STATE='" + fips + "'";
      return Promise.all([4, 5].map(function (n) {   // towns and cities, then places that are not incorporated
         return get(census + 'Places_CouSub_ConCity_SubMCD/MapServer/' + n + '/query?f=json&returnGeometry=false&outFields=INTPTLAT,INTPTLON&where=' + encodeURIComponent(where));
      })).then(function (r) { var p = first(r[0]) || first(r[1]); return p && found(p.INTPTLAT, p.INTPTLON); });
   }
   // a street address: the Census Bureau's address finder, which answers with a script
   function street(text) {
      return new Promise(function (ok) {
         var s = document.createElement('script'), name = 'found' + Date.now();
         function end(v) { clearTimeout(timer); s.remove(); ok(v); }
         var timer = setTimeout(end, 12000, null);
         window[name] = function (j) { var m = j.result && j.result.addressMatches[0]; end(m ? found(m.coordinates.y, m.coordinates.x) : null); };
         s.onerror = function () { end(null); };
         s.src = 'https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?benchmark=4&format=jsonp&callback=' + name + '&address=' + encodeURIComponent(text);
         document.head.appendChild(s);
      });
   }

   g.Geocoder = function () {};
   g.Geocoder.prototype.geocode = function (q, done) {
      var job;
      if (q.location) {
         var at = '&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&geometry=' + q.location.lng + ',' + q.location.lat;
         job = Promise.all([get(ZIPS + '&outFields=ZCTA5' + at), get(COUNTIES + '&outFields=NAME,STATE' + at)]).then(function (r) {
            var zip = first(r[0]), county = first(r[1]);
            if (!zip || !county) return null;
            var s = states[county.STATE].split(','), name = county.NAME;
            if (county.STATE == '02') name = alaska(name);
            if (county.STATE == '72') name = name.replace(/ Municipio$/, '');
            var parts = [
               {types: ['postal_code'], long_name: zip.ZCTA5},
               {types: ['administrative_area_level_2'], long_name: name},
               {types: ['administrative_area_level_1'], long_name: s[1], short_name: s[0]},
               {types: ['country'], short_name: 'US'}];
            if (county.STATE != '09') return found(q.location.lat, q.location.lng, parts);
            return get(COUNTIES2020 + '&outFields=NAME' + at).then(first, function () { return null; }).then(function (old) {
               if (old) parts.push({types: ['county_before_2022'], long_name: old.NAME});
               return found(q.location.lat, q.location.lng, parts);
            });
         });
      } else if (/^\s*\d{5}(-\d{4})?\s*$/.test(q.address)) {
         job = get(ZIPS + "&outFields=INTPTLAT,INTPTLON&where=ZCTA5%3D'" + q.address.trim().substr(0, 5) + "'").then(function (j) {
            var a = first(j);
            return a && found(a.INTPTLAT, a.INTPTLON);
         });
      } else {
         job = /^\s*\d/.test(q.address) ? street(q.address).then(function (r) { return r || search(q.address); }) : search(q.address);
      }
      job.then(function (r) { return [r || [], r ? 'OK' : 'ZERO_RESULTS']; }, function () { return [[], 'ERROR']; })
         .then(function (a) { done(a[0], a[1]); });
   };
})(google.maps);
