// Author: Robert J. Hijmans
// Date :  June 2008
// Licence GPL v3

// distance based on law of cosines
// http://en.wikipedia.org/wiki/Great_circle_distance

// Port to Javascript by turboperl
// November 2015

function distCosine(p1, p2, r) {
   if (isNaN(r)) r = 6378137;  // 3963.19 mile
   var toRad = Math.PI / 180,
       lat1 = p1[1] * toRad,
       lat2 = p2[1] * toRad,
       dLon = (p1[0]-p2[0]) * toRad;
   return r * Math.acos(Math.sin(lat1) * Math.sin(lat2) + Math.cos(lat1)* Math.cos(lat2) * Math.cos(dLon));
}