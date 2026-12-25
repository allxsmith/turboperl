// Author: Robert J. Hijmans
// October 2009
// version 1.0
// license GPL3

// Port to Javascript by turboperl
// November 2015


function antipodal(p1, p2, tol)
{
   if (isNaN(tol)) tol = 1e-9;
   var diflon = Math.abs(p1[0] - p2[0]),
       diflat = Math.abs(p1[1] + p2[1]);
   return (diflat < tol) && (diflon > (180 - tol));
}

function antipode(p) { return [(p[0]+360) % 360 - 180, -p[1]] }