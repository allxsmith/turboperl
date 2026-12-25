// Based on code by Jason_Steven
// http://forum.worldwindcentral.com/showthread.php?p=69704

// Port to Javascript by turboperl
// November 2015

function areaPolygon(poly,r)
{  
/* poly is array of points [lon,lat] in degrees
   r = 6378137;    // in meters  
   r = 3963.189;   // in miles  
   */
   
   haversine = function(x) { return ( 1 - Math.cos(x) ) / 2 }
   
   var lam1, lam2, beta1, beta2, cosB1, cosB2;

   if (isNaN(r)) r=6378137;
   
   // rotate?
   var x = poly.map(function(p){return p[0]});
   var y = poly.map(function(p){return p[1]});
   var dif1 = x.max() - x.min();
   if (dif1 > 180) {
      var x2 = x.map(function(e){ return e % 360 - 180 });
      dif2 = x2.max() - x2.min(); 
      if (dif2 < dif1)
         x = x2;
   }
   var toRad = Math.PI / 180;
   x = x.map(function(e){return e*toRad});
   y = y.map(function(e){return e*toRad});
   for (var j=0, sum=0, k; j<poly.length ; j++) {
      var k = j+1;
      if (j == 0) {
         lam1  = x[j];
         beta1 = y[j];
         lam2  = x[k];
         beta2 = y[k];
         cosB1 = Math.cos(beta1);
         cosB2 = Math.cos(beta2);
      }
      else {
         k = (j + 1) % poly.length;
         lam1  = lam2;
         beta1 = beta2;
         lam2  = x[k];
         beta2 = y[k];
         cosB1 = cosB2;
         cosB2 = Math.cos(beta2);
      }
      if (lam1 != lam2) {
         var hav = haversine(beta2 - beta1) + cosB1 * cosB2 * haversine(lam2 - lam1);
         var a = 2 * Math.asin(Math.sqrt(hav));
         var b = Math.PI / 2 - beta2;
         var c = Math.PI / 2 - beta1;
         var s = ( a + b + c ) / 2;
         var t = Math.tan(s/2) * Math.tan((s-a)/2) * Math.tan((s-b)/2) * Math.tan((s-c)/2);
         var excess = Math.abs( 4 * Math.atan( Math.sqrt( Math.abs( t ) ) ) );
         if (lam2 < lam1) excess = -excess;
         sum += excess;
      }
   }
   return Math.abs(sum) * r * r;
}



/* example

block = [[-77.010159,38.838658],[-77.010416,38.838312],[-77.010439,38.83828],[-77.01048,38.838226],
         [-77.012465,38.83868],[-77.012415,38.838817],[-77.012293,38.839142],[-77.011385,38.838939],
         [-77.010557,38.838748],[-77.010254,38.838676],[-77.010159,38.838658]];


area = areaPolygon(block);
print('area:', area);

area: 10549.460437882783

*/