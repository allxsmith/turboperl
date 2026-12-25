// Author: Robert J. Hijmans
// April 2010
// version 0.1
// license GPL3

// Port to Javascript by turboperl
// November 2015

function mercator(p, inverse, r)
{
   if (isNaN(r)) r = 6378137;
   if (typeof p[0] === 'number') { 
      if (inverse) {
         p[1] = Math.PI/2 - 2 * Math.atan(Math.exp(-p[1] / r)),
         p[0] /= r;
         return p.map(degrees)
      } else {
         p = p.map(radians);
         p[1] = r * Math.log( Math.tan(p[1]) + (1 / Math.cos(p[1])))
         p[0] *= r;
         return p;
      }
   } else {
      return p.map(function(e){return mercator(e, inverse, r)});
   }
}



/* examples
   a = mercator([52,5]);
   print(a);
   a = mercator(a, inverse=true);
   print(a);
*/