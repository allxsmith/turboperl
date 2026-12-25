/*							euclid.c
 *
 *	Rational arithmetic routines
 *
 *
 *
 * SYNOPSIS:
 *
 * 
 * typedef struct
 *      {
 *      var n;  numerator
 *      var d;  denominator
 *      }fract;
 *
 * radd( a, b, c )      c = b + a
 * rsub( a, b, c )      c = b - a
 * rmul( a, b, c )      c = b * a
 * rdiv( a, b, c )      c = b / a
 * euclid( &n, &d )     Reduce n/d to lowest terms,
 *                      return greatest common divisor.
 *
 * Arguments of the routines are pointers to the structures.
 * The double precision numbers are assumed, without checking,
 * to be integer valued.  Overflow conditions are reported.
 */


/* Add fractions. */

function radd( f1, f2, f3 )
fract *f1, *f2, *f3;
{
var gcd, d1, d2, gcn, n1, n2;

n1 = f1.n;
d1 = f1.d;
n2 = f2.n;
d2 = f2.d;
if( n1 == 0.0 )
	{
	f3.n = n2;
	f3.d = d2;
	return;
	}
if( n2 == 0.0 )
	{
	f3.n = n1;
	f3.d = d1;
	return;
	}

var a = {n:d1, d:d2};
var b = {n:n1, d:n2};
gcd = euclid( a ); /* common divisors of denominators */
gcn = euclid( b ); /* common divisors of numerators */
/* Note, factoring the numerators
 * makes overflow slightly less likely.
 */
f3.n = ( b.n1 * a.d2 + b.n2 * a.d1) * gcn;
f3.d = a.d1 * a.d2 * gcd;
euclid( f3 );
}

/* Subtract fractions. */

function rsub( f1, f2, f3 )
// fract *f1, *f2, *f3;
{
var gcd, d1, d2, gcn, n1, n2;

n1 = f1.n;
d1 = f1.d;
n2 = f2.n;
d2 = f2.d;
if( n1 == 0.0 )
	{
	f3.n = n2;
	f3.d = d2;
	return;
	}
if( n2 == 0.0 )
	{
	f3.n = -n1;
	f3.d = d1;
	return;
	}

var a = {n:d1, d:d2};
var b = {n:n1, d:n2};
gcd = euclid( a ); /* common divisors of denominators */
gcn = euclid( b ); /* common divisors of numerators */
f3.n = (b.n2 * a.d1 - b.n1 * a.d2) * gcn;
f3.d = a.d1 * a.d2 * gcd;
euclid( f3 );
}




/* Multiply fractions. */

function rmul( ff1, ff2, ff3 )
//fract *ff1, *ff2, *ff3;
{
var d1, d2, n1, n2, BIG=(1.0/MACHEP);

n1 = ff1.n;
d1 = ff1.d;
n2 = ff2.n;
d2 = ff2.d;

if( (n1 == 0.0) || (n2 == 0.0) )
	{
	ff3.n = 0.0;
	ff3.d = 1.0;
	return;
}
var a = {n:n1, d:d2};
var b = {n:n2, d:d1};
euclid( a ); /* cross cancel common divisors */
euclid( b );
ff3.n = a.n1 * b.n2;
ff3.d = b.d1 * a.d2;
/* Report overflow. */
if( (fabs(ff3.n) >= BIG) || (fabs(ff3.d) >= BIG) )
	{
	mtherr( "rmul", OVERFLOW );
	return;
	}
/* euclid( &ff3.n, &ff3.d );*/
}



/* Divide fractions. */

function rdiv( ff1, ff2, ff3 )
//fract *ff1, *ff2, *ff3;
{
var d1, d2, n1, n2, BIG=(1.0/MACHEP);

n1 = ff1.d;	/* Invert ff1, then multiply */
d1 = ff1.n;
if( d1 < 0.0 )
	{ /* keep denominator positive */
	n1 = -n1;
	d1 = -d1;
	}
n2 = ff2.n;
d2 = ff2.d;
if( (n1 == 0.0) || (n2 == 0.0) )
	{
	ff3.n = 0.0;
	ff3.d = 1.0;
	return;
	}

var a = {n:n1, d:d2};
var b = {n:n2, d:d1};
euclid( a ); /* cross cancel common divisors */
euclid( b );
ff3.n = a.n1 * b.n2;
ff3.d = b.d1 * a.d2;
/* Report overflow. */
if( (fabs(ff3.n) >= BIG) || (fabs(ff3.d) >= BIG) )
	{
	mtherr( "rdiv", OVERFLOW );
	return;
	}
/* euclid( &ff3.n, &ff3.d );*/
}





/* Euclidean algorithm
 *   reduces fraction to lowest terms,
 *   returns greatest common divisor.
 */


var euclid( f )
{
var n, d, q, r, BIG=(1.0/MACHEP);

n = f.n; /* Numerator. */
d = f.d; /* Denominator. */

/* Make numbers positive, locally. */
if( n < 0.0 )
	n = -n;
if( d < 0.0 )
	d = -d;

/* Abort if numbers are too big for integer arithmetic. */
if( (n >= BIG) || (d >= BIG) )
	{
	mtherr( "euclid", OVERFLOW );
	return(1.0);
	}

/* Divide by zero, gcd = 1. */
if(d == 0.0)
	return( 1.0 );

/* Zero. Return 0/1, gcd = denominator. */
if(n == 0.0)
	{
/*
	if( f.d < 0.0 )
		f.d = -1.0;
	else
		f.d = 1.0;
*/
	f.d = 1.0;
	return( d );
	}

while( d > 0.5 )
	{
/* Find integer part of n divided by d. */
	q = floor( n/d );
/* Find remainder after dividing n by d. */
	r = n - d * q;
/* The next fraction is d/r. */
	n = d;
	d = r;
	}

if( n < 0.0 )
	mtherr( "euclid", UNDERFLOW );

f.n /= n;
f.d /= n;
return( n );
}

