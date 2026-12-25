// Robert Hijmans
// April 2010
// version 1
// License GPL3

// Port to Javascript by turboperl
// November 2015

function perimeter(p,r)
{
   // p is array of points [lat,lon]
   if (isNaN(r)) r=6378137;
   for (var i=0, j, d=0, n=p.length; i<n; i++) {
      j = (i+1) % n;
      d += distHaversine(p[i], p[j], r);
   }
   return d;
}

/* Example:
   p = [[-20,-180], [55,-140], [0,10], [-60,-140], [-20,-180]];
   print(perimeter(p));
*/