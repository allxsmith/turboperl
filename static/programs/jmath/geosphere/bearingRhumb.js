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


function bearingRhumb(p1, p2)
{  // A rhumb line is a path of constant bearing from p1 to p2
   if (p1[0]==p2[0] && p1[1]==p2[1])   // p1 == p2
      return NaN;
   
   var toRad  = Math.PI / 180, 
       lon1 = p1[0] * toRad,
       lat1 = p1[1] * toRad,
       lon2 = p2[0] * toRad,
       lat2 = p2[1] * toRad,
       dLon = lon2-lon1,
       dPhi = Math.log(Math.tan(lat2/2 + Math.PI/4)/Math.tan(lat1/2+Math.PI/4));
   if (Math.abs(dLon) > Math.PI) 
      dLon = (dLon > 0) ? -(2*Math.PI-dLon) : 2*Math.PI+dLon;
   
   var brng = Math.atan2(dLon, dPhi);
   brng /= toRad;
   brng = (brng+360) % 360;
   return brng;
}

/* examples

brng = bearingRhumb([10,10],[20,20]);
print(brng);

*/
