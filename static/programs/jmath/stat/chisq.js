/* Chi-Square distribution methods
 * from R : A Computer Langage for Statistical Data Analysis
 */
 
pchisq = function(x, df, lambda) {
   if (!lambda)
      lambda = 0;
	df = Math.floor(df + 0.5);
	if (df <= 0 || lambda < 0) {
		warn("DOMAIN_ERROR: pchisq");
		return NaN;
   }
   if (x <= 0)
      return 0;
   if (lambda == 0) // use central chisq
      return igamma(x / 2, df / 2);
   return nc_chisq(x,df,lambda);
}

qchisq = function(p, df, lambda) {
   if (!lambda)
      lambda = 0;
	df = Math.floor(df + 0.5);
	if (p < 0 || p >= 1 || df < 1 || lambda < 0) {
		warn("DOMAIN_ERROR: qchisq");
		return NaN;
   }
	if (p == 0)
		return 0;	
   if (lambda == 0) // use central chisq
      return 2 * igammai(p, df / 2);
   return inv_nc_chisq(p,df,lambda);
}

rchisq =  function(df, lambda) {
   if (!lambda)
      lambda = 0;
   if (df < 0 || lambda < 0 || (lambda==0 && df==0)) {
		warn("DOMAIN_ERROR: rchisq");
		return NaN;
   }
   if (lambda == 0)
	   return rgamma(df / 2, 2);
	var r = rpois(lambda / 2);
	if (r > 0)  r = rchisq(2 * r);
	if (df > 0) r += rgamma(df / 2, 2);
	return r;
}

/********************* Noncentral Chi-square routine ********************/

nc_chisq = function(x, v, lambda)
{
   var sum, a, t, eps=1e-12
   var i;

   if (x <= 0)
      return 0;
   a = 0.5*lambda;
   for (i=1, t=1, sum=pchisq(x,v); t > eps; i++) {
      t *= a/i;
      sum += t*pchisq(x,v+i+i);
   }
   return exp(-a)*sum;
}

inv_nc_chisq = function(pval, v, lambda)
{
   var l, u, mid, tol=1e-12;

   for (u=1; nc_chisq(u,v,lambda) < pval ; u *= 2);
   for (l=u; nc_chisq(l,v,lambda) > pval ; l *= 0.5);
   while ((u-l) > tol) {
      mid = (l+u)*0.5;
      if (nc_chisq(mid,v,lambda) < pval)
         l = mid;
      else
         u = mid;
   }
   return (l+u)*0.5;
}
