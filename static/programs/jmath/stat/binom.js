/* Binomial distribution methods
 * from R : A Computer Langage for Statistical Data Analysis
 */

dbinom = function(x, n, p) {
	x = Math.floor(x + 0.5);
	n = Math.floor(n + 0.5);
	if (n <= 0 || p < 0 || p > 1) {
		warn("DOMAIN_ERROR");
		return NaN;
   }
	if (x < 0 || x > n)
		return 0;
	if (p == 0)
	   return (x == 0) ? 1 : 0;
	if (p == 1)
	   return (x == n) ? 1 : 0;
	return Math.exp(lchoose(n, x) + Math.log(p) * x + (n - x) * Math.log(1 - p));
}

pbinom = function(x, n, p) {
	x = Math.floor(x + 0.5);
	n = Math.floor(n + 0.5);
	if (p <= 0 || p >= 1) {
		warn("DOMAIN_ERROR: pbinom");
		return NaN;
   }
	if (x < 0) return 0;
	if (n <= x) return 1;
	return pbeta(1 - p, n - x, x + 1);
}

qbinom = function(x, n, p)
{
	var q, mu, sigma, gamma, z, y;

	n = Math.floor(n + 0.5);
	if (x < 0.0 || x > 1.0 || p <= 0.0 || p >= 1.0 || n <= 0.0) {
		warn("DOMAIN_ERROR: qbinom");
		return NaN;
   }	if (x == 0.0) return 0.0;
	if (x == 1.0) return n;

	q = 1.0 - p;
	mu = n * p;
	sigma = Math.sqrt(n * p * q);
	gamma = (q-p)/sigma;
	z = qnorm(x, 0.0, 1.0);
	y = Math.floor(mu + sigma * (z + gamma * (z*z - 1.0) / 6.0) + 0.5);

	z = pbinom(y, n, p);
	if(z >= x) {
		/* search to the left */
		for(;;) {
			if((z = pbinom(y - 1, n, p)) < x)
				return y;
			y = y - 1;
		}
	}
	else {
		/* search to the right */
		for(;;) {
			if((z = pbinom(y + 1, n, p)) >= x)
				return y + 1;
			y = y + 1;
		}
	}
}

