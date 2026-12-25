/*                     polyn.c
 *                     polyr.c
 * Arithmetic operations on polynomials
 *
 * In the following descriptions a, b, c are polynomials of degree
 * na, nb, nc respectively.  The degree of a polynomial cannot
 * exceed a run-time value MAXPOL.  An operation that attempts
 * to use or generate a polynomial of higher degree may produce a
 * result that suffers truncation at degree MAXPOL.  The value of
 * MAXPOL is set by calling the function
 *
 *     polini( maxpol );
 *
 * where maxpol is the desired maximum degree.  This must be
 * done prior to calling any of the other functions in this module.
 * Memory for internal temporary polynomial storage is allocated
 * by polini().
 *
 * Each polynomial is represented by an array containing its
 * coefficients, together with a separately declared integer equal
 * to the degree of the polynomial.  The coefficients appear in
 * ascending order; that is,
 *
 *                                        2                      na
 * a(x)  =  a[0]  +  a[1] * x  +  a[2] * x   +  ...  +  a[na] * x  .
 *
 *
 *
 * sum = poleva( a, na, x );   Evaluate polynomial a(t) at t = x.
 * polprt( a, na, D );      Print the coefficients of a to D digits.
 * polclr( a, na );      Set a identically equal to zero, up to a[na].
 * polmov( a, na, b );      Set b = a.
 * poladd( a, na, b, nb, c );   c = b + a, nc = max(na,nb)
 * polsub( a, na, b, nb, c );   c = b - a, nc = max(na,nb)
 * polmul( a, na, b, nb, c );   c = b * a, nc = na+nb
 *
 *
 * Division:
 *
 * i = poldiv( a, na, b, nb, c );   c = b / a, nc = MAXPOL
 *
 * returns i = the degree of the first nonzero coefficient of a.
 * The computed quotient c must be divided by x^i.  An error message
 * is printed if a is identically zero.
 *
 *
 * Change of variables:
 * If a and b are polynomials, and t = a(x), then
 *     c(t) = b(a(x))
 * is a polynomial found by substituting a(x) for t.  The
 * subroutine call for this is
 *
 * polsbt( a, na, b, nb, c );
 *
 *
 * Notes:
 * poldiv() is an integer routine; poleva() is double.
 * Any of the arguments a, b, c may refer to the same array.
 *
 */

var pt1 = [];
var pt2 = [];
var pt3 = [];

/* Maximum degree of polynomial. */
var MAXPOL = 0;

/* maximum size polynomial. */
var psize = 0;

/* Initialize max degree of polynomials */
function polini( maxdeg )
{
MAXPOL = maxdeg;
psize = (maxdeg + 1);

/* Allocate new arrays */
pt1 = new Array(psize); /* used by polsbt */
pt2 = new Array(psize); /* used by polsbt */
pt3 = new Array(psize); /* used by polmul */
}

/* Print the coefficients of a, with d decimal precision.
 */

function polprt( a, na, d )
{
var i, format;

/* Create format descriptor string for the printout.
 * Do this partly by hand, since sprintf() may be too
 * bug-ridden to accomplish this feat by itself.
 */

format ='%' + (d+8) + '.' + d + 'f';

/* Now do the printing.
 */
for( i=0; i<=na; i++ )
   {
   printf( format, a[i] );
   }
printf( "\n" );
}


/* Set a = 0.
 */
function polclr( a, n )
{
var i;

if( n > MAXPOL )
   n = MAXPOL;
for( i=0; i<=n; i++ )
   a[i] = 0.0;
}


/* Set b = a.
 */
function polmov( a, na, b )
{
var i;

if( na > MAXPOL )
   na = MAXPOL;

for( i=0; i<= na; i++ )
   {
   b[i] = a[i];
   }
}


/* c = b * a.
 */
function polmul( a, na, b, nb, c )
{
var i, j, k, nc;
var x;

nc = na + nb;
polclr( pt3, MAXPOL );

for( i=0; i<=na; i++ )
   {
   x = a[i];
   for( j=0; j<=nb; j++ )
      {
      k = i + j;
      if( k > MAXPOL )
         break;
      pt3[k] += x * b[j];
      }
   }

if( nc > MAXPOL )
   nc = MAXPOL;
for( i=0; i<=nc; i++ )
   c[i] = pt3[i];
}

 
/* c = b + a.
 */
function poladd( a, na, b, nb, c )
{
var i, n;

if( na > nb )
   n = na;
else
   n = nb;

if( n > MAXPOL )
   n = MAXPOL;

for( i=0; i<=n; i++ )
   {
   if( i > na )
      c[i] = b[i];
   else if( i > nb )
      c[i] = a[i];
   else
      c[i] = b[i] + a[i];
   }
}


/* c = b - a.
 */
function polsub( a, na, b, nb, c )
{
var i, n;

if( na > nb )
   n = na;
else
   n = nb;

if( n > MAXPOL )
   n = MAXPOL;

for( i=0; i<=n; i++ )
   {
   if( i > na )
      c[i] = b[i];
   else if( i > nb )
      c[i] = -a[i];
   else
      c[i] = b[i] - a[i];
   }
}


/* c = b/a
 */
function poldiv( a, na, b, nb, c )
{
var quot;
var ta, tb, tq;
var i, j, k, sing;

sing = 0;

/* Allocate temporary arrays.  This would be quicker
 * if done automatically on the stack, but stack space
 * may be hard to obtain on a small computer.
 */
ta = new Array( psize );
polclr( ta, MAXPOL );
polmov( a, na, ta );

tb = new Array( psize );
polclr( tb, MAXPOL );
polmov( b, nb, tb );

tq = new Array( psize );
polclr( tq, MAXPOL );

/* What to do if leading (constant) coefficient
 * of denominator is zero.
 */
if( a[0] == 0.0 )
   {
   for( i=0; i<=na; i++ )
      {
      if( ta[i] != 0.0 )
         break;
      }
   if (i > na) {
      mtherr( "poldiv", SING );
      return( sing );
   }

/* Reduce the degree of the denominator. */
   for( i=0; i<na; i++ )
      ta[i] = ta[i+1];
   ta[na] = 0.0;

   if( b[0] != 0.0 )
      {
/* Optional message:
      printf( "poldiv singularity, divide quotient by x\n" );
*/
      sing += 1;
      }
   else
      {
/* Reduce degree of numerator. */
      for( i=0; i<nb; i++ )
         tb[i] = tb[i+1];
      tb[nb] = 0.0;
      }
/* Call self, using reduced polynomials. */
   sing += poldiv( ta, na, tb, nb, c );
   return( sing );
   }

/* Long division algorithm.  ta[0] is nonzero.
 */
for( i=0; i<=MAXPOL; i++ )
   {
   quot = tb[i]/ta[0];
   for( j=0; j<=MAXPOL; j++ )
      {
      k = j + i;
      if( k > MAXPOL )
         break;
      tb[k] -= quot * ta[j];
      }
   tq[i] = quot;
   }
/* Send quotient to output array. */
polmov( tq, MAXPOL, c );

return( sing );
}


/* Change of variables
 * Substitute a(y) for the variable x in b(x).
 * x = a(y)
 * c(x) = b(x) = b(a(y)).
 */

function polsbt( a, na, b, nb, c )
{
var i, j, k, n2;
var x;

/* 0th degree term:
 */
polclr( pt1, MAXPOL );
pt1[0] = b[0];

polclr( pt2, MAXPOL );
pt2[0] = 1.0;
n2 = 0;

for( i=1; i<=nb; i++ )
   {
/* Form ith power of a. */
   polmul( a, na, pt2, n2, pt2 );
   n2 += na;
   x = b[i];
/* Add the ith coefficient of b times the ith power of a. */
   for( j=0; j<=n2; j++ )
      {
      if( j > MAXPOL )
         break;
      pt1[j] += x * pt2[j];
      }
   }

k = n2 + nb;
if( k > MAXPOL )
   k = MAXPOL;
for( i=0; i<=k; i++ )
   c[i] = pt1[i];
}


/* Evaluate polynomial a(t) at t = x.
 */
function poleva( a, na, x )
{
var s;
var i;

s = a[na];
for( i=na-1; i>=0; i-- )
   {
   s = s * x + a[i];
   }
return(s);
}
