// Author: Robert J. Hijmans
// April 2010
// version 0.1
// license GPL3

// See http://local.wasp.uwa.edu.au/~pbourke/geometry/polyarea/

// Port to Javascript by turboperl
// November 2015

function centroid(x)
{
// x is polygon of [lat,lon] points
   var dif1 = x.map(function(p){return p[0]}).range();
   var rotated = false;
   if (dif1 > 180) {
   	var x2 = x.map(function(p){ return [p[0] % 360 -180,p[1]] });
   	var dif2 = x2.map(function(p){return p[0]}).range();
   	if (dif2 < dif1) {
   		rotated = true;
   		x = x2;
   	}
   }

   x = mercator(x, false, 1);
   var cenM = x.centroid();
   var cenG = mercator(cenM, true, 1);
   
   if (rotated) {
   	cenG[0] = cenG[0] + 180;
   	cenG[0] = normalizeLonDeg(cenG[0]);
   }
return cenG;
}
