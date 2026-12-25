/* Negative Binomial distribution methods
 * from R : A Computer Langage for Statistical Data Analysis
 */
 
dnbinom = function(x, n, p)
{
	x = Math.floor(x + 0.5);
	n = Math.floor(n + 0.5);
	if (n < 1 || p <= 0 || p >= 1) {
		warn("DOMAIN_ERROR; dnbinom");
		return NaN;
   }
	if (x < 0)
		return 0;
	return Math.exp(lchoose(x+n-1,x)
	    + n * Math.log(p) + x * Math.log(1 - p));
}

pnbinom = function(x, n, p)
{
   x = Math.floor(x + 0.5);
	n = Math.floor(n + 0.5);
	if (p <= 0 || p >= 1) {
		warn("DOMAIN_ERROR; pnbinom");
		return NaN;
   }
	if (x < 0) return 0;
	return ibeta(p, n, x + 1);	   
}

rnbinom = function(n, p)
{
   n = Math.floor(n + 0.5);
   if (n <= 0.0 || p <= 0.0 || p >= 1.0) {
		warn("DOMAIN_ERROR; rnbinom");
		return NaN;
   }
   return rpois(rgamma(n, (1.0 - p) / p));
}
