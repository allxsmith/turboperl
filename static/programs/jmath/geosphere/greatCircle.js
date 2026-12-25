// author Robert Hijmans
// October 2009
// version 0.1
// license GPL

// Port to Javascript by turboperl
// November 2015


function greatCircle(p1, p2, n)
{
   if (isNaN(n)) n = 360;
   for (var i=1, gc=[]; i<=n; i++) {
      lon = i * 360 / n - 180;
      lat = gcLat(p1, p2, lon);
      gc.push([lon,lat]); 
   }
   return gc;
}

/* example

gc = greatCircle([5,52], [-120,37], 12);

gc.forEach(function(p){print(p)});
-150,-21.42928
-120,37
-90,59.50024
-60,65.42701
-30,64.43209
0,55.09798
30,21.42928
60,-37
90,-59.50024
120,-65.42701
150,-64.43209
180,-55.09798

*/
