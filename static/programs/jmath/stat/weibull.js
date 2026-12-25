/* Weibull distribution methods
 * from R : A Computer Langage for Statistical Data Analysis
 */
 
dweibull = function(x, shape, scale) {
	if (shape <= 0 || scale <= 0) {
		warn("DOMAIN_ERROR: dweibull");
		return NaN;
   }
	if (x > 0) {
		var tmp1 = Math.pow(x / scale, shape - 1),
		    tmp2 = tmp1 * (x / scale);
		return shape * tmp1 * Math.exp(-tmp2) / scale;
	}
	return 0;
}

pweibull = function(x, shape, scale) {
	if (shape <= 0 || scale <= 0) {
		warn("DOMAIN_ERROR: pweibull");
		return NaN;
   }
	if (x > 0)
		return 1 - Math.exp(-Math.pow(x / scale, shape));
	return 0;
}

qweibull = function(x, shape, scale) {
	if (shape <= 0 || scale <= 0 || x < 0 || x >= 1) {
		warn("DOMAIN_ERROR: qweibull");
		return NaN;
   }
	if (x > 0)
		return scale * Math.pow(-Math.log(1 - x), 1 / shape);
	return 0;
}

rweibull = function(shape, scale) {
   if (shape <= 0.0 || scale <= 0.0) {
	   warn("DOMAIN_ERROR: rweibull");
	   return NaN;
	}
   return scale * Math.pow(-Math.log(Math.random()), 1 / shape);
}
