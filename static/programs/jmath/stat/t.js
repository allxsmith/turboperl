/* student's T distribution methods
 * from R : A Computer Langage for Statistical Data Analysis
 */
 
dt = function(x, n) {
	n = Math.floor(n + 0.5);
	if (n <= 0.0) {
		warn("DOMAIN_ERROR: dt");
		return NaN;
   }
	return Math.pow(1 + x * x / n, -0.5 * (n + 1))
			/ (Math.sqrt(n) * beta(0.5, 0.5 * n));
}

pt =  function(x, n,lambda) {
   if (!lambda) lambda=0;
   if (lambda == 0)
	   return ibeta(0.5*(1+x/Math.sqrt(x*x+n)),n/2,n/2)
	return tnc(x,n,lambda);
}

qt = function(p, n, lambda) {
   if (!lambda) lambda=0;
   if (lambda == 0) {
   	var x = ibetai(2 * Math.min(p, 1 - p), 0.5 * n, 0.5);
   	x = Math.sqrt(n * (1 - x) / x);
   	return (p > .5) ? x : -x;
   }
   return inv_nc_t(p,n,lambda)
}

rt = function(df, lambda) {
   if (!lambda) lambda=0;
   return (gauss() + lambda) / Math.sqrt(rchisq(df) / df);
}


/******************************************************************************

double tnc ( double t, double df, double delta, int ifault )

******************************************************************************/
/*
  Purpose:

    TNC computes the tail of the noncentral T distribution.

  Discussion:

    This routine computes the cumulative probability at T of the
    non-central T-distribution with DF degrees of freedom (which may
    be fractional) and non-centrality parameter DELTA.

  Licensing:

    This code is distributed under the GNU LGPL license. 

  Modified:

    13 November 2010

  Author:

    Original FORTRAN77 version by Russell Lenth.
    C version by John Burkardt.

  Reference:

    Russell Lenth,
    Algorithm AS 243:
    Cumulative Distribution Function of the Non-Central T Distribution,
    Applied Statistics,
    Volume 38, Number 1, 1989, pages 185-189.

    William Guenther,
    Evaluation of probabilities for the noncentral distributions and
    difference of two T-variables with a desk calculator,
    Journal of Statistical Computation and Simulation,
    Volume 6, Number 3-4, 1978, pages 199-206.

  Parameters:

    Input, double T, the point whose cumulative probability
    is desired.

    Input, double DF, the number of degrees of freedom.

    Input, double DELTA, the noncentrality parameter.

    Output, int ifault, error flag.
    0, no error.
    nonzero, an error occcurred.

    Output, double TNC, the tail of the noncentral
    T distribution.
*/
function tnc ( t, df, delta, ifault )
{
  var a;
  var albeta;
  var alnrpi = 0.57236494292470008707;
  var b;
  var del;
  var en;
  var errbd;
  var errmax = 1.0E-10;
  var geven;
  var godd;
  var half;
  var itrmax = 100;
  var lambda;
  var negdel;
  var one;
  var p;
  var q;
  var r2pi = 0.79788456080286535588;
  var rxb;
  var s;
  var tt;
  var two;
  var value;
  var x;
  var xeven;
  var xodd;

  value = 0.0;

  if ( df <= 0.0 )
  {
    ifault = 2;
    return value;
  }

  ifault = 0;

  tt = t;
  del = delta;
  negdel = 0;

  if ( t < 0.0 )
  {
    negdel = 1;
    tt = - tt;
    del = - del;
  }
/*
  Initialize twin series.
*/
  en = 1.0;
  x = t * t / ( t * t + df );

  if ( x <= 0.0 )
  {
    ifault = 0;
    value += pnorm ( -del );

    if ( negdel )
    {
      value = 1.0 - value;
    }
    return value;
  }

  lambda = del * del;
  p = 0.5 * exp ( - 0.5 * lambda );
  q = r2pi * p * del;
  s = 0.5 - p;
  a = 0.5;
  b = 0.5 * df;
  rxb = pow ( 1.0 - x, b );
  albeta = alnrpi + lgamma ( b ) - lgamma ( a + b );
  xodd = incbet(a,b,x);
  godd = 2.0 * rxb * exp ( a * log ( x ) - albeta );
  xeven = 1.0 - rxb;
  geven = b * x * rxb;
  value = p * xodd + q * xeven;
/*
  Repeat until convergence.
*/
  for ( ; ; )
  {
    a = a + 1.0;
    xodd = xodd - godd;
    xeven = xeven - geven;
    godd = godd * x * ( a + b - 1.0 ) / a;
    geven = geven * x * ( a + b - 0.5 ) / ( a + 0.5 );
    p = p * lambda / ( 2.0 * en );
    q = q * lambda / ( 2.0 * en + 1.0 );
    s = s - p;
    en = en + 1.0;
    value += (p * xodd + q * xeven);
    errbd = 2.0 * s * ( xodd - godd );

    if ( errbd <= errmax )
    {
      ifault = 0;
      break;
    }

    if ( itrmax < en )
    {
      ifault = 1;
      break;
    }
  }

  value += pnorm ( -del );

  if ( negdel )
  {
    value = 1.0 - value;
  }

  return value;
}

// nc-t not as accurate as tnc
nc_t = function(t, v, d)
{
   var G1  =0.3989422804;
   var G2  =0.1591549431;
   var G3  =2.5066282746;
   var EPS =1.0e-6;
   var EMIN=12.5;
   var k, f, isodd;
   var a, b, rb, da, drb, fmkm1, fmkm2, fkm1, fk, ak, sum;

   f = floor(v);
   if (f > 100) {
      a = sqrt(0.5*v) * exp(lgamma(0.5*(v-1)) - lgamma(0.5*v)) * d;
      return pnorm( (t-a) / sqrt(v*(1.0+sqr(d))/(v-2.0)-sqr(a)));
   }
   a = t/sqrt(v);
   b = v/(v+sqr(t));
   rb = sqrt(b);
   da = d*a;
   drb = d*rb;
   isodd = f % 2;
   sum = 0;
   if (f == 1) 
      return pnorm(-drb) + 2.0 * tfn(drb,a);
   fmkm2 = 0;
   if (fabs(drb) < EMIN)
      fmkm2 = a * rb*exp(-0.5*sqr(drb)) * pnorm(a*drb)*G1;
   fmkm1 = b * da * fmkm2;
   if (fabs(d) < EMIN)
      fmkm1 += b * a * G2 * exp(-0.5*sqr(d));
   sum = (isodd) ? fmkm1 : fmkm2;
   for (ak=1.0, fk=2.0, k=2; k<=f-2; k+=2) {
      fkm1 = fk-1;
      fmkm2 = b * (da * ak * fmkm1 + fmkm2) * fkm1 / fk;
      ak = 1.0 / (ak * fkm1);
      fmkm1 = b * (da * ak * fmkm2 + fmkm1) * fk / (fk+1);
      sum += (isodd) ? fmkm1 : fmkm2;
      ak = 1.0/ (ak * fk);
      fk += 2.0;
   }
   if (isodd)
      return pnorm(-drb) + 2.0*(sum + tfn(drb,a));
   return pnorm(-d) + G3*sum;
}

// Owen's T-function
tfn = function(x, fx)
{
   var TP  =0.159155;
   var TV1 =1.0e-35;
   var TV2 =15.0;
   var TV3 =15.0;
   var TV4 =1.0e-5;
   var r = [
      0.0763766935, 0.0745864932, 0.0710480546, 0.0658443192, 0.0590972659, 
      0.0509650599, 0.0416383708, 0.0313360242, 0.0203007149, 0.0088070035
      ];
   var u= [
      0.0382682606, 0.1138929255, 0.1868530443, 0.2554335010, 0.3180268404, 
      0.3731659532, 0.4195584859, 0.4561172141, 0.4819859636, 0.4965642995
      ];
   var x1, x2, xs, fxs, r1, r2, rt;
   var i;

   if (fabs(x) < TV1)
      return TP * atan(fx);
   if (fabs(x)>TV2 || fabs(fx)<TV1)
      return 0;
   xs = -0.5*sqr(x);
   x2 = fabs(fx);
   fxs = sqr(fx);
   if (log(1.0+fxs) - xs*fxs >= TV3) {
      x1 = 0.5*x2;
      fxs *= 0.25;
      for ( ;; ) {
         rt = fxs + 1.0;
         x2 = x1 + (xs*fxs + TV3 - log(rt)) / (2.0*x1*(1.0/rt-xs));
         fxs = sqr(x2);
         if (fabs(x2-x1) < TV4) break;
         x1 = x2;
         }
      }
   for (rt=0, i=0; i<10; i++) {
      r1 = 1.0 + fxs*sqr(0.5+u[i]);
      r2 = 1.0 + fxs*sqr(0.5-u[i]);
      rt += r[i] * (exp(xs*r1)/r1 + exp(xs*r2)/r2);
      }
   rt = fabs(rt*x2*TP);
   return (fx < 0) ? -rt : rt;
   }


inv_nc_t = function(pval, n, delta)
   {
   var l, u, mid, TOLER=1e-12;

   if (delta == 0) return qt(pval,n);
   if (pval < pnorm(-delta))
      for (l=-1, u=0; pt(l,n,delta) > pval ; ) {
         u = l;
         l += l;
         }
   else 
      for (l=0, u=1; pt(u,n,delta) < pval ; ) {
         l = u;
         u += u;
         }
   while ( (u-l) > TOLER) {
      mid = (l+u)*0.5;
      if (tnc(mid,n,delta) < pval)
         l = mid;
      else
         u = mid;
      }
   return (l+u)*0.5;
}
