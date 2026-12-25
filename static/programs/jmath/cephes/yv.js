/*
 *
 * SYNOPSIS:
 *
 * double v, x, yv();
 *
 * y = yv( v, x );
 *
 *
 *
 * DESCRIPTION:
 *
 * Computes the Bessel function Yv(x) with noninteger v, argument x.
 * Negative x is rejected.
 *
 *
 *
 *
 * ACCURACY:
 *
 * Not accurately characterized, but spot checked against tables.
 *
 */

/*
Cephes Math Library Release 2.81:  June, 2000
Copyright 1984, 1987, 1989, 2000 by Stephen L. Moshier
*/


function yv( v, x )
{
var y, t,
    n;   // int

if( x < 0.0 )
   {
      mtherr( "yv", DOMAIN );
      return( 0.0 );
   }
y = floor( v );
if( y == v )
   {
   n = v;
   y = yn( n, x );
   return( y );
   }
t = Math.PI * v;
y = (cos(t) * jv( v, x ) - jv( -v, x ))/sin(t);
return( y );
}
