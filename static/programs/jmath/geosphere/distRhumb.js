// author of original JavaScript code: Chris Vennes
// (c) 2002-2009 Chris Veness
// http://www.movable-type.co.uk/scripts/latlong.html
// Licence: LGPL, without any warranty express or implied

// see http://williams.best.vwh.net/avform.htm//Rhumb
// for the original formulae

// Port to R by Robert Hijmans
// October 2009
// version 0.1
// license GPL3

// Port to Javascript by turboperl
// November 2015

function distRhumb(p1, p2, r)
{
// distance on a rhumb line
   if (isNaN(r)) r = 6378137;  // 3963.19 mile
   var toRad  = Math.PI / 180, 
       lon1 = p1[0] * toRad,
       lat1 = p1[1] * toRad,
       lon2 = p2[0] * toRad,
       lat2 = p2[1] * toRad,
       dLat = lat2-lat1,
       dLon = Math.abs(lon2-lon1),
       dPhi = Math.log(Math.tan(lat2/2 + Math.PI/4)/Math.tan(lat1/2 + Math.PI/4));
   
   var q = (Math.abs(dLat) > 1e-10) ? dLat/dPhi : Math.cos(lat1);
   
   // if dLon over 180° take shorter rhumb across 180° meridian:
   if (dLon > Math.PI)
      dLon = 2*Math.PI - dLon;  
   
   var d = Math.sqrt(dLat*dLat + q*q*dLon*dLon);
   return d * r;
}

/* examples

d = distRhumb([10,10],[20,20]);
print(d);

*/

