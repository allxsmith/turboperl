/* Gamma distribution methods
 * from R : A Computer Langage for Statistical Data Analysis
 */

dgamma = function(x, shape, scale)
{
   if (isNaN(scale)) scale=1;
	if (shape <= 0.0 || scale <= 0.0) {
		warn("DOMAIN_ERROR: dgamma");
		return NaN;
   }
	if (x < 0.0)
		return 0.0;
	if (x == 0.0) {
		if (shape < 1.0) {
			warn("POS_RANGE_ERROR: dgamma");
			return NaN;
			}
		if (shape > 1.0) {
			return 0.0;
		}
		return 1.0 / scale;
	}
	x = x / scale;
	return Math.exp((shape-1) * Math.log(x) - x - lgamma(shape)) / scale;
}

pgamma = function(x, shape, scale)
{
   if (isNaN(scale)) scale=1;
	if (shape <= 0.0 || scale <= 0.0) {
		warn("DOMAIN_ERROR: pgamma");
		return NaN;
   }
   return igamma(x * scale, shape);
}

qgamma = function(p, shape, scale)
{
   if (isNaN(scale)) scale=1;
   if (p <0 || shape <= 0.0 || scale <= 0.0) {
		warn("DOMAIN_ERROR: qgamma");
		return NaN;
   }
	return (p < 1) ? igammai(p, shape) / scale : Infinity;
}

rgamma =  function(shape, scale)
{
   if (isNaN(scale)) scale=1;
   if (shape <= 0.0 || scale <= 0.0) {
		warn("DOMAIN_ERROR: rgamma");
		return NaN;
   }
   return randg(shape) * scale;
}

/*   Computes random variate from the gamma distribution,
 *
 *                   1/s (x/s)^{a-1} exp(-x/s)
 *        p(x;a,s) = -----------------------
 *                            (a-1)!
 *
 *   where `s' is the scale (= 1/lambda in other parametrizations)
 *     and `a' is the shape parameter ( = alpha in other contexts).
 *
 *   Returns a gamma deviate by the method of Marsaglia and Tsang.
 */
randg = function(shape)
{
  /* assumes shape > 0 and scale=1 */
 
   if (shape < 1) {
      var u = Math.random();
      return randg(1 + shape) * Math.pow(u, 1 / shape);
   }
 
   var x, v, u,
       d = shape - 1/3,
       c = 1 / Math.sqrt(9*d);

   while (1) {
      do {
         x = gauss();
         v = 1.0 + c * x;
      } while (v <= 0);
 
      v = v * v * v;
      u = Math.random();
 
      if (u < 1 - 0.0331 * x * x * x * x) 
         break;
 
      if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v)))
         break;
   }
   return d * v;
}