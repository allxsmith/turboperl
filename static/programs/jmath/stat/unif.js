/* Uniform distribution methods
 * from R : A Computer Langage for Statistical Data Analysis
 */

dunif = function(x, a, b) {
	if (b <= a) {
		warn("DOMAIN_ERROR: dunif");
		return NaN;
   }
	if (a <= x && x <= b)
		return 1.0 / (b - a);
	return 0.0;
}

punif = function(x, a, b) {
	if (b <= a) {
		warn("DOMAIN_ERROR: punif");
		return NaN;
   }
	if (x <= a)
		return 0.0;
	if (x >= b)
		return 1.0;
	return (x - a) / (b - a);
}

qunif = function(x, a, b)
{
	if (b <= a || x < 0 || x > 1) {
		warn("DOMAIN_ERROR: qunif");
		return NaN;
   }
	return a + x * (b - a);
}

runif =  function(n,a, b) {
	if (b <= a) {
		warn("DOMAIN_ERROR: runif");
	//	return NaN;
   }
   for (z=[]; n--; )
	   z.push((b<=a) ? NaN : a + (b - a) * Math.random());
	return z;
}
