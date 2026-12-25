function pow(x,p) { return Math.pow(x,p)   }
function powi(x,p){ return Math.pow(x,p)   }
function sqrt(x)  { return Math.sqrt(x)    }
function exp(x)   { return Math.exp(x)     }
function log(x)   { return Math.log(x)     }
function fabs(x)  { return Math.abs(x)     }
function floor(x) { return Math.floor(x)   }
function ceil(x)  { return Math.ceil(x)    }

function sin(x)   { return Math.sin(x)     }
function cos(x)   { return Math.cos(x)     }
function tan(x)   { return Math.tan(x)     }

function asin(x)  { return Math.asin(x)    }
function acos(x)  { return Math.acos(x)    }
function atan(x)  { return Math.atan(x)    }
function atan2(x,y)  { return Math.atan2(x,y)    }

function sinh(x)  { return Math.sinh(x)    }
function cosh(x)  { return Math.cosh(x)    }
function tanh(x)  { return Math.tanh(x)    }

function log10(x) { return log(x)/log(10)  }
function exp10(x) { return exp(x*log(10))  }
function log2(x)  { return log(x)/log(2)   }
function exp2(x)  { return exp(x*log(2))   }

function expm1(x) { return Math.exp(x) - 1 }
function log1p(x) { return Math.log(1 + x) }

/* consistent function names, calling args */
function lgamma(x)     { return lgam(x)       }
function igamma(x,a)   { return igam(a,x)     }
function igammai(p,a)  { return igami(a,1-p)  }
function besselJ(x,n)  { return jn(n,x)       }
function ibeta(x,a,b)  { return incbet(a,b,x) }
function ibetai(p,a,b) { return incbi(a,b,p)  }

/* constants */
var pi = Math.PI;

// Erf relationship to Incomplete Gamma
// erf(x)  = return x < 0.0 ? -igam(0.5,x*x)  : igam(0.5,x*x);
// erfc(x) = return x < 0.0 ? -igamc(0.5,x*x) : igamc(0.5,x*x);
// erfcinv(p) = return (p > 1) ? -Math.sqrt(igami(0.5,2-p)) :  Math.sqrt(igami(0.5,p))
// erfinv(p)  = return erfcinv(1-p);

// Erfc relationship to Incomplete Normal
// norminv(p)= -SQRT2 * erfcinv(2p)
// norm(p) = 0.5 * erfc(-x/sqrt(2))

// natural log factorial of n
function lfactorial(n) { return n < 0 ? NaN : gammaln(n + 1) }

// factorial of n
factorial = function(n) {
   return n < 0 ? NaN : gamma(n + 1);
}

function choice(x)
{
   return x[Math.floor(Math.random()*x.length)]
}

function lfastchoose(n, k)
{
   return lgamma(n + 1.0) - lgamma(k + 1.0) - lgamma(n - k + 1.0);
}

function fastchoose(n, k)
{
   return Math.exp(lfastchoose(n, k));
}

function lchoose(n, k)
{
   n = Math.floor(n + 0.5);
   k = Math.floor(k + 0.5);
   if (k < 0 || n < k) {
      warn("DOMAIN_ERROR: lchoose");
      return NaN;
   }
   return lfastchoose(n, k);
}

function choose(n, k)
{
   n = Math.floor(n + 0.5);
   k = Math.floor(k + 0.5);
   if (k < 0 || n < k) {
      warn("DOMAIN_ERROR: choose");
      return NaN;
   }
   return Math.floor(Math.exp(lfastchoose(n, k)) + 0.5);
}

// permutations of n, m
permutation = function(n, m) {
   return factorial(n) / factorial(n - m);
}


function dmach()
{
   var eps=1.0, tiny, huge, s;
   do {
      eps = eps / 2.0;
      s = 1.0 + eps;
   }
   while(s > 1.0);
   eps = 2.0 * eps;
   s = 1.0;
   do {
      tiny = s;
      s = s / 16.0;
   }
   while(s * 1.0 != 0.0);
   tiny = (tiny / eps) * 100.0;
   huge = 1.0 / tiny;

   print('eps=',eps);
   print('tiny=', tiny);
   print('huge=',huge);
}

function sign(x,y)
{ 
   if (isNaN(y)) return x>0 ? 1 : (x<0 ? -1 : 0)
   return sign(y) * Math.abs(x);
}

// also known as trunc(x)
function int(x) { return x > 0 ? Math.floor(x) : Math.ceil(x) }   // equivalently (x >= 0.0) ? floor(x) : -floor(-x);


function fmod(x, y)
{  // x % y for floats
   var quot = x/y;
   return x - (quot < 0.0 ? ceil(quot) : floor(quot)) * y;
}


// rround from R package: truncates to ndp digits
// round(x,ndp) does true rounding to ndp digits (see jmath.htm)
function rround(x, ndp)
{
   var pow10, sgn, intx, MAXPLACES=14;

   ndp = Math.floor(ndp+0.5);
   if (ndp > MAXPLACES)
      ndp = MAXPLACES;
   pow10 = Math.pow(10.0, ndp);
   sgn = 1.0;
   if(x < 0.0) {
      sgn = -sgn;
      x = -x;
   }
   if (ndp > 0.0) {
      intx = Math.floor(x);
      x = x - intx;
   } else {
      intx = 0.0;
   }
   return sgn * (pow10*intx + int(x*pow10))/pow10;
}

// prec from R package
function rprec(x, digits)
{
   var pow10, sgn, MAXPLACES=14;

   digits = floor(digits+0.5);

   if (digits > MAXPLACES)
      digits = MAXPLACES;
   else if (digits < 1)
      digits = 1;

   if (x == 0.0) return x;
   sgn = 1.0;
   if(x < 0.0) {
      sgn = -sgn;
      x = -x;
   }
   pow10 = pow(10.0, digits-floor(log10(x))-1.0);
   return sgn*floor(x*pow10+0.5)/pow10;
}

function newton(fn,fnp,x,tol,maxiter)
{
/* x=cos(x) so find root of x-cos(x)
 * root = newton(function(x){return x-Math.cos(x)},function(x){return 1+Math.sin(x)},.7);
 * print(root,Math.cos(root));
 */
   tol = tol || 1e-10;
   maxiter = maxiter || 100;
   var iter=0;
   do {
      x = x - fn(x)/fnp(x);
      if (++iter > maxiter) {
         print('Exceeded max iterations.');
         return x;
      }
   } while (Math.abs(fn(x)) > tol);
   return x;
}

function binsearch(f,xa,xb,tol,iter)
{
   if (arguments.length<3) {
      print('usage: binsearch(f,xa,xb,tol=1e-10,iter=100)');
      return NaN;
   }
   tol = tol || 1e-10;
   iter = iter || 100;
   var fm, xm, dm,
       fa = f(xa),
       fb = f(xb);
   if (fa == 0) return xa;
   if (fb == 0) return xb;
   if (fa*fb > 0) {
      warn("xa and xb have the same sign.\n");
      return NaN;
   }
   if (tol <= 0) {
      warn("binsearch; non-positive tol value.\n");
      return NaN;
   }
   dm = xb - xa;
   while (iter--) {
      dm *= 0.5;
      xm = xa + dm;
      //if(Math.abs(dm) < tol) return xm;
      fm = f(xm);
      if (fa*fm > 0)
         xa = xm;
      if (Math.abs(fm) < tol)
         return xm; 
   }
   print("binsearch: iter exceeded.");
   return xm;   
}

function zero_search(fn, x0, x1, tol)
{
   var f0, f1, fc, xc;
   
   tol = tol || 1e-10;
   f0 = fn(x0);
   f1 = fn(x1);
   if (f0 == 0) return x0;
   if (f1 == 0) return x1;
   if (f0*f1 > 0) {
      warn("x0 and x1 have the same sign\n");
      return NaN;
   }
   if (tol <= 0) {
      warn("non-positive tol value\n");
      return NaN;
   }
   for(;;) {
      xc = 0.5*(x0+x1);
      if(Math.abs(x0-x1) < tol) return xc;
      fc = fn(xc);
      if(fc == 0) return xc;
      if(f0*fc > 0) {
         x0 = xc;
         f0 = fc;
      }
      else {
         x1 = xc;
         f1 = fc;
      }
   }
}


// integration by trapezoidal rule
function integrate(fn,a,b,n)
{
   var h = (b-a)/n;
   var sum = (fn(a)+fn(b))/2;
   for (var k=1; k<n; k++)
      sum += fn(a + k*h);
   return h * sum;  
}

function bessj0( x )
/*------------------------------------------------------------*/
/* PURPOSE: Evaluate Bessel function of first kind and order  */
/*          0 at input x                                      */
/*------------------------------------------------------------*/
{
   var ax,z,xx,y,ans,ans1,ans2;

   ax = Math.abs(x);
   if (ax < 8.0) {
      y=x*x;
      ans1=57568490574.0+y*(-13362590354.0+y*(651619640.7
         +y*(-11214424.18+y*(77392.33017+y*(-184.9052456)))));
      ans2=57568490411.0+y*(1029532985.0+y*(9494680.718
         +y*(59272.64853+y*(267.8532712+y*1.0))));
      ans=ans1/ans2;
   } else {
      z=8.0/ax;
      y=z*z;
      xx=ax-0.785398164;
      ans1=1.0+y*(-0.1098628627e-2+y*(0.2734510407e-4
         +y*(-0.2073370639e-5+y*0.2093887211e-6)));
      ans2 = -0.1562499995e-1+y*(0.1430488765e-3
         +y*(-0.6911147651e-5+y*(0.7621095161e-6
         -y*0.934935152e-7)));
      ans=Math.sqrt(0.636619772/ax)*(Math.cos(xx)*ans1-z*Math.sin(xx)*ans2);
   }
   return ans;
}

function bessj1(x)
/*------------------------------------------------------------*/
/* PURPOSE: Evaluate Bessel function of first kind and order  */
/*          1 at input x                                      */
/*------------------------------------------------------------*/
{
   var ax,z,xx,y,ans,ans1,ans2;

   ax = Math.abs(x);
   if (ax < 8.0) {
      y=x*x;
      ans1=x*(72362614232.0+y*(-7895059235.0+y*(242396853.1
         +y*(-2972611.439+y*(15704.48260+y*(-30.16036606))))));
      ans2=144725228442.0+y*(2300535178.0+y*(18583304.74
         +y*(99447.43394+y*(376.9991397+y*1.0))));
      ans=ans1/ans2;
   } else {
      z=8.0/ax;
      y=z*z;
      xx=ax-2.356194491;
      ans1=1.0+y*(0.183105e-2+y*(-0.3516396496e-4
         +y*(0.2457520174e-5+y*(-0.240337019e-6))));
      ans2=0.04687499995+y*(-0.2002690873e-3
         +y*(0.8449199096e-5+y*(-0.88228987e-6
         +y*0.105787412e-6)));
      ans=Math.sqrt(0.636619772/ax)*(Math.cos(xx)*ans1-z*Math.sin(xx)*ans2);
      if (x < 0.0) ans = -ans;
   }
   return ans;
}
