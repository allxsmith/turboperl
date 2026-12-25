/* Hypergeometric distribution methods
 * from R : A Computer Langage for Statistical Data Analysis
 */

dhyper = function(x, NR, NB, n) {
   x = Math.floor(x + 0.5);
   NR = Math.floor(NR + 0.5);
   NB = Math.floor(NB + 0.5);
   var N = NR + NB;
   n = Math.floor(n + 0.5);
   if (NR <= 0 || NR <= 0 || n <= 0 || n > N) {
      warn("DOMAIN_ERROR: dhyper");
      return NaN;
   }
   if (x < Math.max(0, n - NB) || x > Math.min(n, NR))
      return 0.0;
   return Math.exp(lchoose(NR, x) + lchoose(NB, n - x)
          - lchoose(N, n));
}

phyper = function(x, NR, NB, n) {
   x = Math.floor(x + 0.5);
   NR = Math.floor(NR + 0.5);
   NB = Math.floor(NB + 0.5);
   var N = NR + NB;
   n = Math.floor(n + 0.5);
   if (NR <= 0 || NR <= 0 || n <= 0 || n > N) {
      warn("DOMAIN_ERROR: phyper");
      return NaN;
   }
   var xstart = Math.max(0, n - NB);
   var xend = Math.min(n, NR);
   if (x < xstart) return 0.0;
   if (x >= xend) return 1.0;
   var xr = xstart,
   xb = n - xr,
   term = Math.exp(lchoose(NR, xr) + lchoose(NB, xb)
         - lchoose(N, n));
   NR = NR - xr;
   NB = NB - xb;
   var sum = 0.0;
   while (xr <= x) {
      sum += term;
      xr++;
      NB++;
      term *= (NR / xr) * (xb / NB);
      xb--;
      NR--;
   }
   return sum;
}
