/* Exponential distribution methods
 * from R : A Computer Langage for Statistical Data Analysis
 */

dexp = function(x, scale) {
	if (scale <= 0) {
		warn("DOMAIN_ERROR: dexp");
		return NaN;
   }
	if (x < 0)
		return 0;
	return Math.exp(-x / scale) / scale;
}

pexp = function(x, scale) {
	if (scale <= 0.0) {
		warn("DOMAIN_ERROR: pexp");
		return NaN;
   }
   if (x <= 0)
	   return 0;
   return 1 - exp(-x / scale);
}

qexp = function(x, scale) {
	if (scale <= 0.0 || x < 0.0 || x >= 1.0) {
		warn("DOMAIN_ERROR: qexp");
		return NaN;
   }
	if (x <= 0.0)
		return 0.0;
	return - scale * Math.log(1 - x);
}
	
rexp = function(scale) {
	return - scale * Math.log(Math.random());
}
