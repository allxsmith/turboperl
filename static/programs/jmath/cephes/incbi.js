/*                   incbi()
 *
 *      Inverse of imcomplete beta integral
 *
 *
 *
 * SYNOPSIS:
 *
 * double a, b, x, y, incbi();
 *
 * x = incbi( a, b, y );
 *
 *
 *
 * DESCRIPTION:
 *
 * Given y, the function finds x such that
 *
 *  incbet( a, b, x ) = y .
 *
 * The routine performs interval halving or Newton iterations to find the
 * root of incbet(a,b,x) - y = 0.
 *
 *
 * ACCURACY:
 *
 *                      Relative error:
 *                x     a,b
 * arithmetic   domain  domain  # trials    peak       rms
 *    IEEE      0,1    .5,10000   50000    5.8e-12   1.3e-13
 *    IEEE      0,1   .25,100    100000    1.8e-13   3.9e-15
 *    IEEE      0,1     0,5       50000    1.1e-12   5.5e-15
 *    VAX       0,1    .5,100     25000    3.5e-14   1.1e-15
 * With a and b constrained to half-integer or integer values:
 *    IEEE      0,1    .5,10000   50000    5.8e-12   1.1e-13
 *    IEEE      0,1    .5,100    100000    1.7e-14   7.9e-16
 * With a = .5, b constrained to half-integer or integer values:
 *    IEEE      0,1    .5,10000   10000    8.3e-11   1.0e-11
 */

/*
Cephes Math Library Release 2.8:  June, 2000
Copyright 1984, 1996, 2000 by Stephen L. Moshier
*/

/*
turboperl : Unable to convert incbi.c to javascript because of goto's.
Using the bisect halving routine instead. Error 1e-12.
*/

function incbi(a,b,p)
{
   if( a <= 0.0 || b <= 0.0 )
   {
      mtherr( "incbi", DOMAIN );
      return( 0.0 );
   }
   if( (p <= 0.0) || ( p >= 1.0) )
   {
      if( p == 0.0 )
      return(0.0);
      if( p == 1.0 )
         return( 1.0 );
      mtherr( "incbi", DOMAIN );
      return( NaN );
   }
   return bisect(function(x){return incbet(a,b,x) - p}, 0,1, 1e-12)
}

/* based on bisect written by Charles Harris charles.harris@sdl.usu.edu */
function bisect(f, xa, xb, tol, iter)
{
   var dm,xm,fm,fa,fb;

   if (arguments.length<3) {
      print('usage: bisect(fn,x0,x1,tol=1e-10,maxiter=100)');
      return NaN;
   }
   if (isNaN(tol)) tol=1e-10;
   if (isNaN(iter)) iter=100;
   fa = f(xa);
   fb = f(xb);
   if (fa == 0) return xa;
   if (fb == 0) return xb;
   if (fa*fb > 0) {
      warn("xa and xb have the same sign\n");
      return NaN;
   }
   if (tol <= 0) {
      warn("non-positive tol value\n");
      return NaN;
   } 
   dm = xb - xa;
   while (iter--) {
      dm *= .5;
      xm = xa + dm;
      fm = f(xm);
      if (fm*fa >= 0)
          xa = xm;
      if (fm == 0 || fabs(dm) < tol)
          return xm;
   }
   warn("iter exceeded: bisect");
   return xm;
}
