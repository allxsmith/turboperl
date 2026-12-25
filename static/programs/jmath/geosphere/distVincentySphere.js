// Author: Robert J. Hijmans
// Date :  June 2008
// Version 0.8 (taken from Raster package)
// Licence GPL v3

// Vincenty formula for a sphere
// http://en.wikipedia.org/wiki/Great_circle_distance

// Port to Javascript by turboperl
// November 2015

function distVincentySphere(p1, p2, r)
{
   if (isNaN(r)) r = 6378137;  // 3963.19 mile
	var toRad = Math.PI / 180,
	    lat1 = p1[1] * toRad,
	    lat2 = p2[1] * toRad,
	    dLon = (p1[0]-p2[0]) * toRad,
	    u = Math.cos(lat2) * Math.sin(dLon),
	    v = Math.cos(lat1) * Math.sin(lat2) -  Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon),
	    x = Math.sqrt(u*u + v*v),
	    y = Math.sin(lat1) * Math.sin(lat2) + Math.cos(lat1) * Math.cos(lat2) * Math.cos(dLon);
	    
	return r * Math.atan2(x, y);
}


/* examples

d = distVincentySphere([0,0],[90,90]);
print(d);

*/