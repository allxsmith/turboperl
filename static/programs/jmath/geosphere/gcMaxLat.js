// Based on formulae by Ed Williams
// http://williams.best.vwh.net/avform.htm

// Port to R by Robert Hijmans
// October 2009
// version 0.1
// License GPL3

// Port to Javascript by turboperl
// November 2015

function gcMaxLat(p1,p2)
{
   var toRad = Math.PI / 180,
       lon = p1[0] * toRad,
       lat = p1[1] * toRad,
       b = bearing(p1, p2) * toRad;

// Clairaut's formula: the maximum latitude of a great circle path, given a bearing and latitude on the great circle
   var maxlat = Math.acos(Math.abs(Math.sin(b) * Math.cos(lat)));
   var maxlon = gcLon(p1,p2,maxlat);
   
   return maxlat / toRad;
}

function gcMinLat(p1,p2) { return -gcMaxLat(p1,p2) }


/* example

 p = gcMaxLat([5,52], [-120,37]);
 print(p);
 65.76869251734931
*/



