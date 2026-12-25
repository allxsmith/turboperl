// based on JavaScript code by Chris Vennes
// (c) 2002-2009 Chris Veness
// http://www.movable-type.co.uk/scripts/latlong.html
// Licence: LGPL, without any warranty express or implied
// see http://williams.best.vwh.net/avform.htm//Rhumb
// for the original formulae

// Robert Hijmans
// October 2009
// version 0.1
// license GPL3

// Port to Javascript by turboperl
// November 2015

function destPointRhumb(p, b, d, r)
{
   if (isNaN(r)) r = 6378137;  // 3963.19 mile
   var toRad = Math.PI / 180,
       lon1 = p[0],
       lat1 = p[1];
   d  /= r; //angular distance in radians
   b *= toRad;
   if (lat1==90 || lat1==-90)
      lat1 = NaN;
   lat1 *= toRad;
   lon1 *= toRad;
   
   var lat2 = lat1 + d * Math.cos(b),
       dLat = lat2-lat1,
       dPhi = Math.log( Math.tan(lat2/2 + Math.PI/4) / Math.tan(lat1/2 + Math.PI/4) ),
       q = (Math.abs(dLat) > 1e-10) ? dLat/dPhi : Math.cos(lat1),
       dLon = d * Math.sin(b) / q;
	
// check for points past the pole../
   if (Math.abs(lat2) > Math.PI/2 && lat2 > 0)
      lat2 = Math.PI-lat2; 
   if (Math.abs(lat2) > Math.PI/2 && lat2 <= 0)
      lat2 = Math.PI-lat2;
  
   var lon2 = (lon1+dLon+Math.PI) % (2*Math.PI) - Math.PI;
 
   return [lon2 / toRad, lat2 / toRad];
}

/* examples

p = destPointRhumb([0,0], 30, 100000);
print(p);

*/

