/* Geometric distribution methods
 * from R : A Computer Langage for Statistical Data Analysis
 */

dgeom = function(x, p) {
	x = Math.floor(x + 0.5);
	if (p <= 0.0 || p >= 1.0) {
		warn("DOMAIN_ERROR");
		return NaN;
   }
	if (x < 0)
		return 0.0;
	return p * Math.pow(1.0 - p, x);
}

pgeom = function(x, p) {
	x = Math.floor(x + 0.5);
	if (p <= 0.0 || p >= 1.0) {
		warn("DOMAIN_ERROR");
		return NaN;
   }
	if (x < 0.0) return 0.0;
	return 1.0 - Math.pow(1 - p, x + 1.0);
}

qgeom = function(x, p) {
	if (x < 0.0 || x > 1.0 || p <= 0.0 || p >= 1.0) {
		warn("DOMAIN_ERROR");
		return NaN;
   }
   if (x == 1)
      return Infinity;
	if (x == 0.0)
		return 0.0;
	return Math.ceil(Math.log(1.0 - x) / Math.log(1.0 - p) - 1);
}

rgeom = function(p) {
   if (p <= 0.0 || p >= 1.0) {
		warn("DOMAIN_ERROR");
		return NaN;
   }
   return nbinom.rand(1,p);
}
