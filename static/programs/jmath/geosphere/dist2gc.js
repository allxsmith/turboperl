// based on code by Ed Williams
// Licence: GPL
// http://williams.best.vwh.net/avform.htm//XTE

// Port to R by Robert Hijmans
// October 2009
// version 0.1
// license GPL3

// Port to Javascript by turboperl
// November 2015

function dist2gc(p1, p2, p3, r)
{  // distance from point p3 to great circle through p1, p2
   // also referred to as the cross track distance or cross track error
   if (isNaN(r)) r=6378137;
   var toRad = Math.PI / 180,
       tc = bearing(p1, p2) * toRad,
       tcp = bearing(p1, p3) * toRad,
       dp = distCosine(p1, p3, 1),
       xtr = r * Math.asin(Math.sin(tcp-tc) * Math.sin(dp));

   return xtr;
}
