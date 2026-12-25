/* Normal distribution methods
 * from R : A Computer Langage for Statistical Data Analysis
 */

dnorm = function(x, mean, sd) {
   if (isNaN(sd)) sd=1;
   if (isNaN(mean)) mean=0;
   if (typeof x === 'number') {
      x = (x - mean) / sd;
      return 1/Math.sqrt(2*Math.PI) * Math.exp(-0.5 * x * x) / sd;
   }
   return x.map(function(e){ e=(e-mean)/sd; return 1/Math.sqrt(2*Math.PI) * Math.exp(-0.5 * e * e) / sd});
}

pnorm = function(x, mean, sd) {
   if (isNaN(sd)) sd=1;
   if (isNaN(mean)) mean=0;
   if (typeof x === 'number')
      return _pnorm((x - mean) / sd);
   return x.map(function(e){return _pnorm((e - mean) / sd)});
}

_pnorm = function(x) { return 0.5 * (1 + erf(x / Math.SQRT2)) }


qnorm = function(p, mean, sd) {
   if (isNaN(sd)) sd=1;
   if (isNaN(mean)) mean=0;
   if (typeof p === 'number')
      return _qnorm(p,mean,sd);
	return p.map(function(e){return _qnorm(e,mean,sd)});
}

_qnorm = function(p, mean, sd) {
   if (p < 0) {
      //warn("DOMAIN_ERROR: qnorm");
      return NaN;
   }
   if (p == 0)
      return -Infinity;
	return (p < 1) ? - Math.SQRT2 * sd * erfcinv(2 * p) + mean : Infinity;
}


rnorm = function(n,mean, sd) {
   if (isNaN(sd)) sd=1;
   if (isNaN(mean)) mean=0;
   for (var z=[]; n--; )
	   z.push(gauss() * sd + mean);
	return z;
}


function snorm()
{
   if (snorm.flag === undefined)
      snorm.flag=false;
   if (snorm.flag) {
      snorm.flag=false;
      return snorm.last;
   }
   // Box-Muller method: x,y are independent normal variates
   var u = Math.random();
   var v = Math.random();
   var r = Math.sqrt(-2*Math.log(u));
   var a = 2*Math.PI*v;
   var x = r * Math.cos(a);
   var y = r * Math.sin(a);
   snorm.flag=true;
   snorm.last = y;
   return x;
}


function gasdev()
{  
   var fac,r,u,v;
   if (gasdev.iset === undefined)
      gasdev.iset=false;
   if  (gasdev.iset) {
      gasdev.iset=false;
      return gasdev.gset;
   }
   // Marsaglia polar method, a modification of Box-Muller
   do {
      u=2.0*Math.random()-1.0;
      v=2.0*Math.random()-1.0;
      r=u*u+v*v;
   } while (r >= 1.0 || r == 0.0);
   fac=Math.sqrt(-2.0*log(r)/r);
   gasdev.gset=u*fac;
   gasdev.iset=true;
   return v*fac;
}

// Uses Kinderman and Monahan method. Reference: Kinderman,
// A.J. and Monahan, J.F., "Computer generation of random
// variables using the ratio of uniform deviates", ACM Trans
// Math Software, 3, (1977), pp257-260. From Python source:
function gauss()
{
   var u1,u2,zz,z,
       NV_MAGICCONST=1.71552776992141; // 4*exp(-0.5)/sqrt(2.0)
   while (1) {
       u1 = Math.random();
       u2 = 1.0 - Math.random();
       z = NV_MAGICCONST*(u1-0.5)/u2;
       zz = z*z/4.0;
       if (zz <= -Math.log(u2))
           break;
   }
   return z;
}
