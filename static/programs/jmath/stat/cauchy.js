/* Cauchy distribution methods
 * from R : A Computer Langage for Statistical Data Analysis
 */

dcauchy = function(x, local, scale) {
	return (scale / (Math.pow(x - local, 2) + Math.pow(scale, 2))) / Math.PI;
}

pcauchy = function(x, local, scale) {
	return Math.atan((x - local) / scale) / Math.PI + 0.5;
}

qcauchy = function(p, local, scale) {
	return local + scale * Math.tan(Math.PI * (p - 0.5));
}

rcauchy = function(local, scale) {
	return gauss() * Math.sqrt(1 / (2 * randg(0.5))) * scale + local;
}
