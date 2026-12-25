/* Poisson distribution methods
 * from R : A Computer Langage for Statistical Data Analysis
 */

dpois = function(x, lambda) {
   return exp(x * log(lambda) - lambda - lgamma(x + 1));
}

ppois = function(x, lambda) {
   return  1 - pgamma(lambda, x + 1, 1);
}

qpois = function(x, lambda)
{
	var mu, sigma, gamma, z, y;

	if (x < 0.0 || x > 1.0 || lambda <= 0) {
		warn("DOMAIN_ERROR: qpois");
		return NaN;
	}
	if (x == 0.0) return 0.0;
	if (x == 1) return Infinity;

	mu = lambda;
	sigma = Math.sqrt(lambda);
	gamma = sigma;
	z = qnorm(x, 0.0, 1.0);
	y = Math.floor(mu + sigma * (z + gamma * (z*z - 1.0) / 6.0) + 0.5);

	z = ppois(y, lambda);
	if(z >= x) {
		/* search to the left */
		for(;;) {
			if((z = ppois(y - 1, lambda)) < x)
				return y;
			y = y - 1;
		}
	}
	else {
		/* search to the right */
		for(;;) {
			if((z = ppois(y + 1, lambda)) >= x)
				return y + 1;
			y = y + 1;
		}
	}
}

rpois = function(lambda) {
   // Knuth
	var p = 1, k = 0, L = Math.exp(-lambda);
	do {
		k++;
		p *= Math.random();
	} while (p > L);
	return k - 1;
}
