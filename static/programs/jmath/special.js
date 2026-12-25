/* consistent function names, calling args */
function lgamma(x)     { return lgam(x)       }
function igamma(x,a)   { return igam(a,x)     }
function igammai(p,a)  { return igami(a,1-p)  }
function besselJ(x,n)  { return jn(n,x)       }
function ibeta(x,a,b)  { return incbet(a,b,x) }
function ibetai(p,a,b) { return incbi(a,b,p)  }

// Erf relationship to Incomplete Gamma
// erf(x)  = return x < 0.0 ? -igam(0.5,x*x)  : igam(0.5,x*x);
// erfc(x) = return x < 0.0 ? -igamc(0.5,x*x) : igamc(0.5,x*x);
// erfcinv(p) = return (p > 1) ? -Math.sqrt(igami(0.5,2-p)) :  Math.sqrt(igami(0.5,p))
// erfinv(p)  = return erfcinv(1-p);

// Erfc relationship to Incomplete Normal
// norminv(p)= -SQRT2 * erfcinv(2p)
// norm(p) = 0.5 * erfc(-x/sqrt(2))


// Log-gamma function 
function gammaln(z)
// See http://lib.stat.cmu.edu/apstat/245
// error less than 1e-14 except around z=1 and z=2.
{
   var x = 0;

   if (z <= 0) return NaN;
   x += 0.1659470187408462e-06/(z+7);
   x += 0.9934937113930748e-05/(z+6);
   x -= 0.1385710331296526    /(z+5);
   x += 12.50734324009056     /(z+4);
   x -= 176.6150291498386     /(z+3);
   x += 771.3234287757674     /(z+2);
   x -= 1259.139216722289     /(z+1);
   x += 676.5203681218835     /(z);
   x += 0.9999999999995183;
   return (Math.log(x)-5.58106146679532777-z+(z-0.5)*Math.log(z+6.5));
}


/* complementary error function
 * 
  Based upon algorithm 5666 for the error function, from:
  Hart, J.F. et al, 'Computer Approximations', Wiley 1968
  Accurate to 1.e-15
 */
function AS66_erfc(x)
{
   var p0 = 220.2068679123761,
       p1 = 221.2135961699311,
       p2 = 112.0792914978709,
       p3 = 33.912866078383,
       p4 = 6.37396220353165,
       p5 = .7003830644436881,
       p6 = .03526249659989109,
       q0 = 440.4137358247522,
       q1 = 793.8265125199484,
       q2 = 637.3336333788311,
       q3 = 296.5642487796737,
       q4 = 86.78073220294608,
       q5 = 16.06417757920695,
       q6 = 1.755667163182642,
       q7 = .08838834764831844,
       expntl, z, p,
       z = fabs(x) * SQRT2;
   if (z > 37.) return x > 0. ? 0. : 2.;
   expntl = exp(z * z * - .5);
   if (z < 10. / SQRT2) // for small z
       p = expntl * ((((((p6 * z + p5) * z + p4) * z + p3) * z + p2) * z + p1) * z + p0)
         / (((((((q7 * z + q6) * z + q5) * z + q4) * z + q3) * z + q2) * z + q1) * z + q0);
   else p = expntl / 2.506628274631001 / (z + 1. / (z + 2. / (z + 3. / (z + 4. / (z + .65)))));
   return x > 0. ? 2. * p : 2. * (1. - p);
}


// natural log factorial of n
function lfactorial(n) { return n < 0 ? NaN : gammaln(n + 1) }

// factorial of n
factorial = function(n) {
   return n < 0 ? NaN : gamma(n + 1);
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


// Returns the error function erf(x)
// Technique of Press et al. is allegedly faster, uses Chebyshev methods.
// erf(x) output seems to agree with Cody's method used in erf.js
// The code is a translation from Press's original C++ code.
function erf_alt(x)
{
   var coef = [
         -1.3026537197817094, 6.4196979235649026e-1, 1.9476473204185836e-2,
         -9.561514786808631e-3, -9.46595344482036e-4, 3.66839497852761e-4,
         4.2523324806907e-5, -2.0278578112534e-5, -1.624290004647e-6,
         1.303655835580e-6, 1.5626441722e-8, -8.5238095915e-8,
         6.529054439e-9, 5.059343495e-9, -9.91364156e-10,
         -2.27365122e-10, 9.6467911e-11, 2.394038e-12,
         -6.886027e-12, 8.94487e-13, 3.13092e-13,
         -1.12708e-13, 3.81e-16, 7.106e-15,
         -1.523e-15, -9.4e-17, 1.21e-16,
         -2.8e-17
      ],
      isneg = false,
      d = 0,
      dd = 0,
      t, ty, tmp, res;
   if (x < 0) {
      x = -x;
      isneg = true;
   }
   t = 2 / (2 + x);
   ty = 4 * t - 2;
   for(var j=coef.length-1; j > 0; j--) {
      tmp = d;
      d = ty * d - dd + coef[j];
      dd = tmp;
   }
   res = t * Math.exp(-x*x + 0.5 * (coef[0] + ty * d) - dd);
   return (isneg) ? res - 1 : 1 - res;
}


// Returns the inverse of the complementary error function
// norminv(p)= -SQRT2 * erfcinv(2p)
/* erfinv, erfcinv are in cephes ndtri
function erfcinv(p)
{
   var j = 0,
      x, err, t, pp;
   if (p > 2 || p < 0) return NaN;
   if (p == 0) return Infinity;
   if (p == 2) return -Infinity;
   pp = (p < 1) ? p : 2 - p;
   t = Math.sqrt(-2 * Math.log(pp / 2));
   x = -0.70711 * ((2.30753 + t * 0.27061) / (1 + t * (0.99229 + t * 0.04481)) - t);
   for(; j < 2; j++) {
      err = erfc(x) - pp;
      x += err / (1.12837916709551257 * Math.exp(-x * x) - x * err);
   }
   return (p < 1) ? x : -x;
}
*/

function erfinv(p) { return 1 - erfcinv(1-p) }


// Returns a normal deviate (mu=0, sigma=1).
// Numerical Recipes
randn = function() {
   var u, v, x, y, q;
   do {
      u = Math.random();
      v = 1.7156 * (Math.random() - 0.5);
      x = u - 0.449871;
      y = Math.abs(v) + 0.386595;
      q = x*x + y * (0.19600 * y - 0.25472 * x);
   } while(q > 0.27597 && (q > 0.27846 || v*v > -4 * Math.log(u) * u*u));
   return v / u;
}


/*   Computes random variate from the gamma distribution,
 *
 *                   1/s (x/s)^{a-1} exp(-x/s)
 *        p(x;a,s) = -----------------------
 *                            (a-1)!
 *
 *   where `s' is the scale (= 1/lambda in other parametrizations)
 *     and `a' is the shape parameter ( = alpha in other contexts).
 *
 *   Returns a gamma deviate by the method of Marsaglia and Tsang.
 */
randg = function(shape)
{
  /* assumes shape > 0 and scale=1 */
 
   if (shape < 1) {
      var u = Math.random();
      return randg(1 + shape) * Math.pow(u, 1 / shape);
   }
 
   var x, v, u,
       d = shape - 1/3,
       c = 1 / Math.sqrt(9*d);

   while (1) {
      do {
         x = randn();
         v = 1.0 + c * x;
      } while (v <= 0);
 
      v = v * v * v;
      u = Math.random();
 
      if (u < 1 - 0.0331 * x * x * x * x) 
         break;
 
      if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v)))
         break;
   }
   return d * v;
}

/* Numerical Recipes
randg = function(shape) {
   var oalph = shape,
      a1, a2, u, v, x;
   if (!shape) shape = 1;
   if(shape < 1) shape += 1;
   a1 = shape - 1 / 3;
   a2 = 1 / Math.sqrt(9 * a1);
   do {
      do {
         x = randn();
         v = 1 + a2 * x;
      } while(v <= 0);
      v = v * v * v;
      u = Math.random();
   } while(u > 1 - 0.331 * Math.pow(x, 4) &&
      Math.log(u) > 0.5 * x*x + a1 * (1 - v + Math.log(v)));
   // alpha > 1
   if(shape == oalph) return a1 * v;
   // alpha < 1
   do { u = Math.random(); } while(u === 0);
   return Math.pow(u, 1 / oalph) * a1 * v;
}
*/