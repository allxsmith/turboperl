/* Log Normal distribution methods
 * from R : A Computer Langage for Statistical Data Analysis
 */
 
dlnorm = function(x, logmean, logsd) {
   if (logsd <= 0.0) {
		warn("DOMAIN_ERROR: dlnorm");
		return NaN;
   }
   if (x > 0.0) {
	   return dnorm(log(x), logmean, logsd) / x;
   }
   return 0.0;	      
}

plnorm =  function(x, logmean, logsd) {
   if (logsd <= 0.0) {
		warn("DOMAIN_ERROR: plnorm");
		return NaN;
   }
   if (x > 0.0)
	   return pnorm(log(x), logmean, logsd);
   return 0.0;
}

qlnorm = function(x,logmean, logsd) {
	if (x < 0.0 || x > 1.0 || logsd <= 0.0) {
		warn("DOMAIN_ERROR: qlnorm");
		return NaN;
   }
   if (x == 1)
      return Infinity;
	if (x > 0.0)
		return Math.exp(qnorm(x, logmean, logsd));
	return 0.0;	   
}

rlnorm = function(mu, sigma) {
	return Math.exp(gauss() * sigma + mu);
}
