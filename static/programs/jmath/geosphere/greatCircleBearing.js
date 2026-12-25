// author Robert Hijmans
// April 2010
// version 0.1
// license GPL

// Port to Javascript by turboperl
// November 2015

function greatCircleBearing(p, brng, n)
{
   if (isNaN(n)) n=360;
   var p2 = destPoint(p, brng, 10000000);
   return greatCircle(p, p2, n);
}
 

// greatCircleBearing([5,52], 45, 12)
