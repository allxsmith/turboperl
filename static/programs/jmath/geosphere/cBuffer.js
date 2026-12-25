function cBuffer(p, d, n, r) {
// calculate circular buffer center p, distance d, n points on buffer
   if (isNaN(r)) r = 6378137;  // 3963.19 mile
   for (var i=0, c=[]; i<n; i++)
      c.push(destPoint(p, i * 360/n, d, r));
   return c;
}

/* example

cBuffer([0,0],10000,12).forEach(function(p){print(p)});

*/
