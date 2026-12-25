// Author: Robert J. Hijmans
// Date :  March 2010
// Version 1.0
// Licence GPL v3

// Port to Javascript by turboperl
// November 2015

function bearing(p1, p2)
{  // initial bearing (0 to 360) from p1 to p2
   var toRad = Math.PI / 180,
       lat1 = p1[1] * toRad,
       lat2 = p2[1] * toRad,
       dLon = (p2[0]-p1[0]) * toRad,
       y = Math.sin(dLon) * Math.cos(lat2);
       x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon),
   // convert to degrees
       azm = Math.atan2(y, x) / toRad;
   // convert to 0 to 360
   return (azm+360) % 360;
}


/* examples

print('bearing:',bearing([10,10],[20,20]));

*/