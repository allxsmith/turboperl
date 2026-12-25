// Author: turboperl
// Nov 2015
// version 0.1
// license GPL3

// Port to Javascript by turboperl
// November 2015

function cartesian(p, inverse, r)
{
   if (isNaN(r)) r = 6378137;
   if (typeof p[0] === 'number') { 
      if (inverse) {
         p[1] /= r;
         p[0] /= (r * Math.cos(p[1]));
         return p.map(degrees);
      } else {
         p = p.map(radians);
         p[0] *= r*Math.cos(p[1]);
         p[1] *= r;
         return p;
      }
   } else {
      return p.map(function(e){return cartesian(e, inverse, r)});
   }
}



/* examples
   a = cartesian([52,5]);
   print(a);
   a = cartesian(a, inverse=true);
   print(a);
*/