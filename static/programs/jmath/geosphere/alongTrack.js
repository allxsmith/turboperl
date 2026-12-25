// based on code by Ed Williams
// licence GPL
// http://williams.best.vwh.net/avform.htm//XTE

// Port to R by Robert Hijmans
// October 2009
// version 0.1
// license GPL3

// Port to Javascript by turboperl
// November 2015

function alongTrackDistance(p1, p2, p3, r)
{
   if (isNaN(r)) r=6378137;
   var toRad  = Math.PI / 180,
      tc = bearing(p1, p2) * toRad,
      tcp = bearing(p1, p3) * toRad,
      dp = distCosine(p1, p3, 1),
      xtr = Math.asin(Math.sin(tcp-tc) * Math.sin(dp)),

// +1/-1 for ahead/behind [lat1,lon1]
      brng = sign(Math.cos(tc - tcp)),
      dist = brng * Math.acos(Math.cos(dp) / Math.cos(xtr)) * r;
	
   return Math.abs(dist);
}

/* examples

   atd = alongTrackDistance([0,0],[60,60],[40,50]);
   print(atd);
   
*/