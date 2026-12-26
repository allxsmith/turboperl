   var datayear='2023', dataname = 'acs'+datayear, curgeo;
   var zipdata  = {};
   var segments = {};
   var gc = {};
   var clat=39.17, clon=-76.84;
   var newloc, latlon, myfips, myloc='', query='';
   var host = 'https://storage.googleapis.com/zipexplorer/tiles';
   //var host = 'http://turboperl.sdf.org/zipexplorer/tiles';
   var zoom=12, minZoom=11, maxZoom=12;
   var debug = false, debug2=false;
   var intro=true;
   var args = window.location.search.substr(1);
   if (args) {
      args = args.split("&");
      for (var i=0; i<args.length; i++) {
         var arg=args[i].replace("/","");
         var kv = arg.split("=");
         var k = kv[0];
         var v = kv[1];
         if (k == "latlon") {
            newloc=true;
            latlon = v.split(",");
            clat=parseFloat(latlon[0]);
            clon=parseFloat(latlon[1]);
         }
         if (k == "host") host=v;
         if (k == "zoom") {
            zoom = parseInt(v);
            zoom = Math.min(Math.max(zoom, minZoom), maxZoom);
         }
         if (k == "loc") myloc=v.replace(/%20/g," ");
         if (k == "q") query=v;
         if (k == "fips") myfips=v;
         if (k == "debug") debug=true;
         if (k == "debug2") debug2=true;
      }
   }
   
   // set defaults if lat,lon undefined or NaN
   if (isNaN(clat) || isNaN(clon)) {
      clat = 39.17;
      clon =-76.84;
      newloc=false;
   }

   //loadSegments('20','21','MD','US');
 
   if (newloc) {
      if (myloc)
         newloc = 'Map Center:<br>&nbsp;' + myloc + '<br>&nbsp;lat: ' + clat.toFixed(6) + ', lon: ' + clon.toFixed(6);
      else
         newloc = 'Map Center:<br>&nbsp;lat: ' + clat.toFixed(6) + ', lon: ' + clon.toFixed(6);
   }

   function set_data(year)
   {
      dataname = 'acs' + year;
      datayear = year;
      debug && console.log('dataname = ' + dataname);
      report(curgeo);
   }
   
   function segmentLoaded(seg) { return segments.hasOwnProperty(seg) }
   
   function updatecontent(s) {document.getElementById("mapcenter").innerHTML = s; }

   function loadSegments()
   {
   for (var i=0; i<arguments.length; i++)
      loadSegment(arguments[i]);
   }

   function loadSegment(seg,geo,recenter)
   {
   
      debug && console.log('Loading segment ' + seg + ' ..');
 
      var xmlhttp = new XMLHttpRequest();
      var name = dataname;   // the year asked for, in case it changes while the file loads

      xmlhttp.onreadystatechange = function() {
          if (this.readyState == 4 && this.status == 200) {
              //var myArr = JSON.parse(this.responseText);
              read(this.responseText);
          }
          else if (this.readyState == 4 && geo)
              report(geo,recenter);   // no such file: say so
      };
      url = 'data/' + seg;
      xmlhttp.open("GET", url, true);
      xmlhttp.send();
      segments[seg] = seg;

      function read(data) {
         var lines = data.split("\n");
         for (var n=0; n<lines.length; n++) {
            var line = lines[n].trim();
            if (line=='') continue
            var a = line.split(",");
            var key = a.shift();
            for (var i=0; i<a.length; i++) {
               if (a[i]=='' || a[i]=='.' || a[i][0]=='-')
                  a[i] = '*'; // no data code
            }
            zipdata[name+key] = a;
         }
         if (geo)
            report(geo,recenter);
      }
      debug && console.log('Segment ' + seg + ' loaded.');
   }
      
   function showContent(html)
   {
      if (intro) {
         intro=false;
         document.getElementById('buttons').style.display = 'block';
      }
      document.getElementById("content").innerHTML = html;
   }

   /*
    0 Total Households
    1 Median Household Income
    2 Median Income, Householder under 25 years
    3 Median Income, Householder 25 to 44 years
    4 Median Income, Householder 45 to 64 years
    5 Median Income, Householder 65 years and over
    6 %Poor - Household median income < $25,000
    7 %Lower Middle Class - income $25,000 to $75,000
    8 %Upper Middle Class - income $75,000 to $150,000
    9 %Wealthy - Household median income $150,000 or more
   10 Per Capita Income
   11 Total Population
   12 %White
   13 %Black
   14 %Asian
   15 %Hispanic
   16 %popunder5
   17 %popUnder18
   18 %pop65+
   19 %Male
   20 %Minority
   21 %Poverty
   22 %Not a Citizen
   23 In labor force
   24 %Unemployed
   25 %Born in US
   26 Median age
   27 No HS degree
   28 HS degree
   29 College degree
   30 Median home price
   31 On Public Assistance
   32 Gini index
   33 medium income black household
   34 medium income asian household
   35 median income nonhispanic white household
   36 median income hispanic household
   37 Vacancy Rate %
   38 %Multi-Racial  (beginning in 2019)
   39 %Foreign Born Citizen
   */

   // Some county names are written another way in the older years: finds the one this year uses
   function countyKey(key)
   {
      if (zipdata.hasOwnProperty(dataname+key)) return key;
      var plain = function(s) {
         return s.normalize('NFD').replace(/[^A-Za-z:]/g,'').toLowerCase().replace('oglalalakota','shannon').replace(/censusarea$/,'');
      }
      var names = [key].concat(gc.oldcounty ? gc.spc + ':' + gc.oldcounty : []).map(plain);
      for (var k in zipdata)
         if (k.indexOf(dataname+gc.spc+':')==0 && names.indexOf(plain(k.substr(dataname.length)))>=0)
            return k.substr(dataname.length);
      return key;
   }

   function report(geo,recenter)
   {
      var html='', key;
           
      curgeo = geo;
      if (geo=='usa')
         key = 'US';
      else
         key = (geo=='zip') ? gc.zip : (geo=='county') ? gc.spc + ':'+ gc.county : gc.spc;

      if (geo=='county') key = countyKey(key);
      if (!zipdata.hasOwnProperty(dataname+key)) {
         var seg = dataname + '.' + key.substr(0,2);
         if (segmentLoaded(seg)) {
            html += '<font class="TEXT1">Oops, information unavailable!</font>';
            showContent(html);
            return;
         }
         else {
            loadSegment(seg,geo,recenter);
            return;
        }
      }
      if (recenter) {
         var point = new google.maps.LatLng(gc.lat,gc.lon);
         map.setCenter( point );
         map.setZoom( zoom );
      }
      html += '<font class="TEXT1">';
      var d = zipdata[dataname+key];
      if (geo=='zip') {
         html += "<b>Zip: " + key + "</b><br>";
      }
      else if (geo=='county') {
         if (gc.spc=='DC')
            html += "<b>U.S. capital: " + gc.state + "</b><br>"
         else
            html += "<b>County: " + key.substr(key.indexOf(':')+1) + ", " + gc.state + "</b><br>"
      }
      else if (geo=='state') {
            if (gc.spc=='DC')
               html += "<b>U.S. capital: " + gc.state + "</b><br>"
            else if (gc.spc=='PR')
               html += "<b>U.S. territory: " + gc.state + "</b><br>"
            else
               html += "<b>State: " + gc.state + "</b><br>"
      }
      else if (geo=='usa') {
         html += "<b>United States</b><br>"
      }
      var body;
      var pctother   = d[12]=="*" ? "*" : (100-d[12]-d[13]-d[14]).toFixed(1);
      var pct18to64  = d[17]=="*" ? "*" : (100-d[17]-d[18]).toFixed(1)
      var pctfemale  = d[19]=="*" ? "*" : (100-d[19]).toFixed(1)
      var pctcitizen = d[22]=="*" ? "*" : (100-d[22]).toFixed(1)
      var pctusborn  = d[25]=="*" ? "*" : (100-d[25]).toFixed(1)
      var pctSomeCol = d[27]=="*" ? "*" : (100-d[27]-d[28]-d[29]).toFixed(1)
        
      body ="</font>"
           +  '<font class="TEXT1">'
           + "&nbsp;Total Population: " + commify(d[11]) + "<br>"
           + "&nbsp;Total Households: " + commify(d[0]) + "<br>"
           + "<br>"
           + "<b>Race</b><br>"
           + "&nbsp;White: " + d[12] + " %<br>"
           + "&nbsp;Black: " + d[13] + " %<br>"
           + "&nbsp;Asian: " + d[14] + " %<br>"
           + "&nbsp;Other: " + pctother + " %<br>"
           + "<br>"

           + "<b>Diversity</b><br>"
           + "&nbsp;Hispanic: " + d[15] + " %<br>"
           + '&nbsp;Minority: ' + d[20] + " %<br>"
	        + (datayear>='2019' ? "&nbsp;Multi-racial: " + d[38] + " %<br>" : "")
           + "<br>"

           + "<b>Age</b><br>"
           + "&nbsp;Median Age: " + d[26] + " Years<br>"
           + "&nbsp;Under 5 Years: " + d[16] + " %<br>"
           + "&nbsp;Under 18 Years: " + d[17] + " %<br>"
           + "&nbsp;18 to 64 Years: " + pct18to64 + " %<br>"
           + "&nbsp;65 and Over: " + d[18] + " %<br>"
           + "<br>"

           + "<b>Sex</b><br>"
           + "&nbsp;Male: " + d[19] + " %<br>"
           + "&nbsp;Female: " + pctfemale + " %<br>"
           + "<br>"

           + "<b>Economy</b><br>"
           + "&nbsp;Median Home Price: $ " + commify(d[30]) + "<br>"
           + "&nbsp;Vacancy Rate: " + d[37] + " %<br>"
           + "&nbsp;Per Capita Income: $ " + commify(d[10]) + "<br>"
           + "&nbsp;Median Household Income: $ " + commify(d[1]) + "<br>"
           + "&nbsp;On Public Assistance: " + d[31] + " %<br>"
           + "&nbsp;Below Poverty level: " + d[21] + " %<br>"
           + '&nbsp;<a href="javascript:help(\'gini\')">Gini</a> Income Inequality: ' + d[32] + "<br>"
           + "<br>"

           + "<b>Employment</b><br>"
           + "&nbsp;Civilian Labor force: " + commify(d[23]) + " persons<br>"
           + "&nbsp;Unemployment: " + d[24] + " %<br>"           
           + "<br>"

           + "<b>Birth</b><br>"
           + "&nbsp;Born in U.S.: " + d[25] + " %<br>"
           + "&nbsp;Foreign Born: " + pctusborn + " %<br>"
           + "<br>"

      if (datayear >= '2021') {
           body += "<b>U.S. Citizenship</b><br>"
           + "&nbsp;All: " + pctcitizen + " %<br>"
           + "&nbsp;Foreign Born: " + d[39] + " %<br>"
           + "<br>";
       }
       else {
           body += "<b>U.S. Citizenship</b><br>"
           + "&nbsp;U.S. Citizen: " + pctcitizen + " %<br>"
           + "&nbsp; Not Citizen: " + d[22] + " %<br>"
           + "<br>";   
       }

       body += "<b>Education</b><br>"
           + "&nbsp;No HS degree: " + d[27] + " %<br>"
           + "&nbsp;HS degree: " + d[28] + " %<br>"
           + "&nbsp;Some College: " + pctSomeCol + " %<br>"
           + "&nbsp;College degree: " + d[29] + " %<br>"
           + "<br>"
           
           + "<b>Median Household Income by Race/Ethnicity</b><br>"
           + "&nbsp;All: $ " + commify(d[1]) + "<br>"
           + "&nbsp;White: $ " + commify(d[35]) + "<br>"
           + "&nbsp;Black: $ " + commify(d[33]) + "<br>"
           + "&nbsp;Asian: $ " + commify(d[34]) + "<br>"
           + "&nbsp;Hispanic: $ "  + commify(d[36]) + "<br>"
           + "<br>"

           + "<b>Median Household Income by Age</b><br>"
           + "&nbsp;Under 25 years: $ "    + commify(d[2]) + "<br>"
           + "&nbsp;25 to 44 years: $ "    + commify(d[3]) + "<br>"
           + "&nbsp;45 to 64 years: $ "    + commify(d[4]) + "<br>"
           + "&nbsp;65 years and over: $ " + commify(d[5]) + "<br>"
           + "<br>"

           + "<b>Households by Median Income</b><br>"
           + "&nbsp;Poor - less than $25,000: " + d[6] + " %<br>"
           + "&nbsp;Lower Middle - $25,000 - $75,000: "  + d[7] + " %<br>"
           + "&nbsp;Upper Middle - $75,000 - $150,000: " + d[8] + " %<br>"
           + "&nbsp;Wealthy - $150,000 or more: "  + d[9] + " %<br>"
           + "<br>";

           + "<hr></hr>"
		   if (datayear == '2000') {
              body += "Source: US Census Bureau. Census 2000 estimates.<br>";;
		   }
		   else {
		      body += "Source: US Census Bureau. The American Community Survey " + datayear + 
                    (geo=='zip' ? ' 5-Year' : ' 5-Year') + " estimates.<br>";
		   }
           body += "* Insufficient data."
           body += "</font>";

      html += body
      showContent(html);

   }
   
   function help(topic)
   {
      if (topic=='gini')
         alert('The Gini Index is a summary measure of income inequality which summarizes ' +
               'the dispersion of income across the entire income distribution. The Gini ' +
               'coefficient ranges from 0, indicating perfect equality (where everyone receives ' +
               'an equal share), to 1, perfect inequality (where only one recipient or group of ' +
               'recipients receives all the income). The Gini is based on the difference between ' +
               'the Lorenz curve (the observed cumulative income distribution) and the notion of ' +
               'a perfectly equal income distribution.');
      else if (topic=='minority')
         alert('A person is a minority if he/she is not a nonhispanic white person. A nonminority' +
               ' is a nonhispanic white.');
   }

   function commify(x,dec) {
      var scommify = function(s) {
         var n = s.length;
         return (n <= 3) ? s : scommify(s.substr(0,n-3))+ ',' + s.substr(n-3,3);
      }
      if (typeof x === 'undefined')
         return x;
      else if (typeof x === 'string') {
         if (isNaN(parseFloat(x))) return x;
         x = parseFloat(x)
      }
      if (!dec)
         return scommify(x.toFixed(0));
   	var s = x.toFixed(dec).split('.');
   	var x1 = s[0];
   	var x2 = s.length > 1 ? '.' + s[1] : '';
   	return scommify(x1) + x2;
   }

   function geocode(address)
   {
    if (!address) return;
    debug && console.log("geocoded address: " + address);
    geocoder.geocode( { 'address': address}, function(results, status) {
      if (status == google.maps.GeocoderStatus.OK) {
         var latLng = results[0].geometry.location;
         var lat = latLng.lat();
         var lon = latLng.lng();
         var point = new google.maps.LatLng(lat,lon);
         map.setCenter( point );
         //map.setZoom( zoom );
         updatecontent('Map Center:<br>&nbsp;' + address + '<br>&nbsp;lat: ' + lat.toFixed(6) + ', lon: ' + lon.toFixed(6));         
      }
    });
   }

   function getLatLon(address)
   {
    if (!address) return;
    debug && console.log("geocoded address: " + address);
    geocoder.geocode( { 'address': address}, function(results, status) {
      if (status == google.maps.GeocoderStatus.OK) {
         var latLng = results[0].geometry.location;
         getZip(latLng.lat(),latLng.lng(),true);
      } else {
         showContent('Oops, Geocoder failed due to: ' + status);
      }
    });
   }

   function getZip(lat,lon,recenter)
   {
    debug && console.log("geocoded LatLon: " + lat + "," + lon);
    var latlng = {lat: parseFloat(lat), lng: parseFloat(lon)};
    geocoder.geocode( {'location': latlng}, function(results, status) {
     if (status == google.maps.GeocoderStatus.OK) {
       debug && console.log(JSON.stringify(results[0]));
       getComponents(results[0]);
       var zip = gc.zip;
       gc.lat=lat;
       gc.lon=lon;
       debug && console.log(JSON.stringify(gc))
       report('zip',recenter);
     } else {
         showContent('Oops, Geocoder failed due to: ' + status);
     }
    });
   }

   function getComponents(json)
   {
      gc = {};
      for (var i=0; i<json.address_components.length; i++) {
         e = json.address_components[i]
         if (e.types[0]=='postal_code')
            gc.zip = e.long_name;
         if (e.types[0]=='administrative_area_level_1') {
            gc.state=e.long_name;
            gc.spc=e.short_name;
         }
         if (e.types[0]=='administrative_area_level_2')
            gc.county=e.long_name;
         if (e.types[0]=='county_before_2022')
            gc.oldcounty=e.long_name;
         if (e.types[0]=='administrative_area_level_3')
            gc.city=e.long_name;
         if (e.types[0]=='country')
            gc.country = e.short_name;
      }
      // handle DC
      if (gc.spc=='DC')
         gc.county = gc.state;
      // handle PR
      if (gc.country=='PR') {
         gc.county = gc.state;
         gc.state = 'Puerto Rico';
         gc.spc = 'PR';
      }
      // if no county picked up so far, try last resort
      // no luck if zip maps to multiple counties
      if (!gc.county)
         gc.county = zip2county[gc.zip];
   }

   function drawCounty(fips)
   {
   
      debug && console.log('Loading Fips ' + fips + ' ..');
 
      var xmlhttp = new XMLHttpRequest();

      xmlhttp.onreadystatechange = function() {
          if (this.readyState == 4 && this.status == 200) {
              //var myArr = JSON.parse(this.responseText);
              read(this.responseText);
          }
      };
      url = 'fips/' + fips + '.txt';
      xmlhttp.open("GET", url, true);
      xmlhttp.send();

      function read(data) {
         var lines = data.split("\n");
         var path=[];
         for (var i=0; i<lines.length; i++) {
            var line = lines[i].trim()
            if (line=='') continue
            var pt = line.split(",");
            path.push(new google.maps.LatLng(parseFloat(pt[0]),parseFloat(pt[1])));
         }
         var polyline = new google.maps.Polyline({
    			map: map,
    			path: path,
    			strokeColor: "#0000FF",
    			strokeWeight: 3,
    			strokeOpacity: 0.8
    		});
      }
   }

   function world2tile(p)
   {
      var scale = 1 << zoom;
      var x = p[0];
      var y = p[1];
      var tile = {x: Math.floor(x * scale / 256), y: Math.floor(y * scale / 256)};
      return tile;
   }

   function world2pixel(p)
   {
      var scale = 1 << zoom;
      var x = p[0];
      var y = p[1];
      var pixel = {x: Math.floor(x * scale), y: Math.floor(y * scale)};
      return pixel;
   }
   
   function project(latLng) {
      var siny = Math.sin(latLng.lat() * Math.PI / 180);
      
      // Truncating to 0.9999 effectively limits latitude to 89.189. This is
      // about a third of a tile past the edge of the world tile.
      siny = Math.min(Math.max(siny, -0.9999), 0.9999);
      
      var x = 256 * (0.5 + latLng.lng() / 360);
      var y = 256 * (0.5 - Math.log((1 + siny) / (1 - siny)) / (4 * Math.PI));
      return [x,y];
   }
