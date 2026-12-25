/* Logistic distribution methods
 * from R : A Computer Langage for Statistical Data Analysis
 */

dlogis = function(x, location, scale) {
	if (scale <= 0.0) {
		warn("DOMAIN_ERROR: dlogis");
		return NaN;
   }
	else {
		var e, f;
		e = Math.exp(-(x - location) / scale);
		f = 1.0 + e;
		return e / (scale * f * f);
   }
}

plogis = function(x, location, scale) {
	if (scale <= 0) {
		warn("DOMAIN_ERROR: plogis");
		return NaN;
   }
   return 1 / (1 + Math.exp(-(x - location) / scale));
}

qlogis = function(x, scale) {
	if (scale <= 0 || x <= 0 || x >= 1) {
		warn("DOMAIN_ERROR: qlogis");
		return NaN;
   }
	return location + scale * log(x / (1 - x));
}

rlogis = function(location, scale) {
   var x = Math.random();
	return location + scale * (Math.log(x) - Math.log(1-x));
}
