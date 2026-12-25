// author Robert Hijmans
// October 2009
// version 0.1
// license GPL3

// based on
// http://williams.best.vwh.net/avform.htm#par

// Port to Javascript by turboperl
// November 2015

function gcLon(p1, p2, lat3) {
// longitudes at which a given great circle crosses a given parallel
// source: http://williams.best.vwh.net/avform.htm
	
   var toRad  = Math.PI / 180, 
       lon1 = p1[0] * toRad,
       lat1 = p1[1] * toRad,
       lon2 = p2[0] * toRad,
       lat2 = p2[1] * toRad,
       lat3 = lat3  * toRad,
       l12 = lon1-lon2,
       A = Math.sin(lat1)*Math.cos(lat2)*Math.cos(lat3)*Math.sin(l12),
       B = Math.sin(lat1)*Math.cos(lat2)*Math.cos(lat3)*Math.cos(l12) - Math.cos(lat1)*Math.sin(lat2)*Math.cos(lat3),
       C = Math.cos(lat1)*Math.cos(lat2)*Math.sin(lat3)*Math.sin(l12),
       lon = Math.atan2(B,A);
	
   if (Math.abs(C) > Math.sqrt(A*A+B*B))
      return NaN;
	   
   var dlon = Math.acos(C/Math.sqrt(A*A+B*B));
   var lon3_1 = normalizeLonRad(lon1 + dlon + lon);
   var lon3_2 = normalizeLonRad(lon1 - dlon + lon);

   return [lon3_1 / toRad, lon3_2 / toRad];
}


/*  example

lon = gcLon([5,52], [-120,37], 40)
print(lon);

*/
