/* Beta distribution methods
 * from R : A Computer Langage for Statistical Data Analysis
 */
dbeta = function(x, a, b) {
	return (x > 1 || x < 0) ? 0 : (Math.pow(x, a - 1) * Math.pow(1 - x, b - 1)) / beta(a, b);
}

pbeta = function(x, a, b) {
	return (x > 1 || x < 0) ? (x > 1) * 1 : incbet(a, b, x);
}

qbeta = function(x, a, b) {
	return incbi(a, b, x);
}

rbeta = function(a, b) {
	//var u = randg(a);
	// return / (u + randg(b));
	var z = rexp(1.0/b);
	return z/(z + rexp(a));
}
