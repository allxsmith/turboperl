// author of original JavaScript code: Chris Vennes
// (c) 2002-2009 Chris Veness
// http://www.movable-type.co.uk/scripts/latlong.html
// Licence: LGPL, without any warranty express or implied

// Port to R by Robert Hijmans
// October 2009
// version 0.1
// license GPL3

// Port to Javascript by turboperl
// November 2015

function distHaversine(p1,p2,r)
// returns great circle distance between LatLon points p1,p2
{
   if (isNaN(r)) r = 6378137;  // 3963.19 mile
   var toRad = Math.PI / 180,
       lon1 = p1[0] * toRad,
       lat1 = p1[1] * toRad,
       lon2 = p2[0] * toRad,
       lat2 = p2[1] * toRad,
       dLat = lat2-lat1,
       dLon = lon2-lon1,
       a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon/2) * Math.sin(dLon/2);
   return 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)) * r;
}
