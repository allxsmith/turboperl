// author of original JavaScript code: Chris Vennes
// (c) 2002-2009 Chris Veness
// http://www.movable-type.co.uk/scripts/latlong.html
// Licence: LGPL, without any warranty express or implied

// Based on formulae by Ed Williams
// http://williams.best.vwh.net/avform.htm

// Port to R by Robert Hijmans
// October 2009
// version 0.1
// License GPL3

// Port to Javascript by turboperl
// November 2015


function destPoint(p, b, d, r) {
// calculate destination point given start point, initial bearing (deg) and distance (km)
// see http://williams.best.vwh.net/avform.htm/LL
// source http://www.movable-type.co.uk/scripts/latlong.html
// (c) 2002-2009 Chris Veness

   if (isNaN(r)) r = 6378137;  // 3963.19 mile
   var toRad = Math.PI / 180,
       lon1 = p[0] * toRad,
       lat1 = p[1] * toRad,
       lat2, lon2;
       
   b *= toRad;
   
   var lat2 = Math.asin( Math.sin(lat1)*Math.cos(d/r) + Math.cos(lat1)*Math.sin(d/r)*Math.cos(b) );
   var lon2 = lon1 + Math.atan2(Math.sin(b)*Math.sin(d/r)*Math.cos(lat1), Math.cos(d/r)-Math.sin(lat1)*Math.sin(lat2));
   lon2 = (lon2+Math.PI) % (2*Math.PI) - Math.PI;  // normalise to -180...+180

   return [lon2 / toRad, lat2 / toRad];
}


/* examples
   p = [52,5]
   d = destPoint(p,30,10000)

   final direction, when arriving at endpoint: 
   finalBearing(p,d)
*/
