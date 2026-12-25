/* F distribution methods
 * from R : A Computer Langage for Statistical Data Analysis
 */

df = function(x, n1, n2) {
	n1 = Math.floor(n1 + 0.5);
	n2 = Math.floor(n2 + 0.5);
	if (n1 <= 0.0 || n2 <= 0.0) {
		warn("DOMAIN_ERROR: df");
		return NaN;
   }
	if (x <= 0.0)
		return 0.0;
	var a = (n1 / n2) * x;
	return Math.pow(a, 0.5 * n1) * Math.pow(1.0 + a, -0.5 * (n1 + n2))
			/ (x * beta(0.5 * n1, 0.5 * n2));
}

pf = function(x, n1, n2, lambda) {
	n1 = Math.floor(n1 + 0.5);
	n2 = Math.floor(n2 + 0.5);
   if (!lambda) lambda=0;
	if (n1 <= 0.0 || n2 <= 0.0 || lambda < 0) {
		warn("DOMAIN_ERROR: pf");
		return NaN;
   }
	if (x <= 0.0)
		return 0.0;	
	if (lambda == 0)
	   return ibeta(n1 * x / (n1 * x + n2), n1 / 2, n2 / 2);
	return nc_f(x,n1,n2,lambda);
}

qf = function(p, n1, n2, lambda) {
	n1 = Math.floor(n1 + 0.5);
	n2 = Math.floor(n2 + 0.5);
   if (!lambda) lambda=0;
	if (p < 0 || p >= 1 || n1 <= 0.0 || n2 <= 0.0 || lambda < 0) {
		warn("DOMAIN_ERROR: qf");
		return NaN;
   }	
	if (p == 0.0)
		return 0.0;
	if (lambda == 0)
	   return n2 / (n1 * (1 / ibetai(p, n1 / 2, n2 / 2) - 1));
	return inv_nc_f(p,n1,n2,lambda);
}

rf = function(df1, df2, lambda) {
   if (!lambda) lambda=0;
	return (rchisq(df1,lambda) / df1) / (rchisq(df2) / df2);
}



/************************ noncentral F routines *************************/

nc_f = function(F, v1, v2, lambda)
{
   var sum, a, x, t, tol=1e-12;
   var i;

   a = 0.5*lambda;
   x = v1*F/(v2+v1*F);
   v1 /= 2;
   v2 /= 2;
   for (i=1, t=1, sum=ibeta(x,v1,v2); t > tol; i++) {
      t *= a/i;
      sum += t*ibeta(x,v1+i,v2);
      }
   return exp(-a)*sum;
}


inv_nc_f = function(pval, v1, v2, lambda)
{
   var l, u, mid, tol=1e-12;

   for (u=1; nc_f(u,v1,v2,lambda) < pval ;  u *= 2);
   for (l=u; nc_f(l,v1,v2,lambda) > pval ;  l *= 0.5);
   while ( (u-l) > tol) {
      mid = (l+u)*0.5;
      if (nc_f(mid,v1,v2,lambda) < pval)
         l = mid;
      else
         u = mid;
      }
   return (l+u)*0.5;
}

