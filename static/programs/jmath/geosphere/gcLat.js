// author Robert Hijmans
// October 2009
// version 0.1
// license GPL

// Port to Javascript by turboperl
// November 2015

function gcLat(p1, p2, lon3) {
// Intermediate points on a great circle
// source: http://williams.best.vwh.net/avform.htm
   var toRad  = Math.PI / 180, 
       lon1 = p1[0] * toRad,
       lat1 = p1[1] * toRad,
       lon2 = p2[0] * toRad,
       lat2 = p2[1] * toRad;
   lon3 *= toRad;
	 
   var notanti = ! antipodal(p1, p2);
	
   // cannot compute this for a meridian
   var notmeridians = ! Math.sin(lon1-lon2)==0;
   var keep = notanti && notmeridians
   if (!keep) return NaN;
	
   var lat3 = Math.atan((Math.sin(lat1)*Math.cos(lat2)*Math.sin(lon3-lon2) -Math.sin(lat2)*Math.cos(lat1)*Math.sin(lon3-lon1)) /
                  (Math.cos(lat1)*Math.cos(lat2)*Math.sin(lon1-lon2)));
   return lat3 / toRad;
}

/* example

lat = gcLat([52,5], [37,-120], -120)
print(lat);

*/