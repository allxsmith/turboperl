/*							struve.c
 *
 *      Struve function
 *
 *
 *
 * SYNOPSIS:
 *
 * double v, x, y, struve();
 *
 * y = struve( v, x );
 *
 *
 *
 * DESCRIPTION:
 *
 * Computes the Struve function Hv(x) of order v, argument x.
 * Negative x is rejected unless v is an integer.
 *
 * This module also contains the hypergeometric functions 1F2
 * and 3F0 and a routine for the Bessel function Yv(x) with
 * noninteger v.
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
var DEBUG=0,
    stop = 1.37e-17;

function onef2( a, b, c, x, err )
//double a, b, c, x;
//double *err;
{
var n, a0, sum, t,
    an, bn, cn, max, z;

an = a;
bn = b;
cn = c;
a0 = 1.0;
sum = 1.0;
n = 1.0;
t = 1.0;
max = 0.0;

var done=0;
do
	{
	if( an == 0 )
	   {
	   done=1;
		break;   //goto done;
		}
	if( bn == 0 )
		break;   //goto error;
	if( cn == 0 )
		break;   //goto error;
	if( (a0 > 1.0e34) || (n > 200) )
		break;   //goto error;
	a0 *= (an * x) / (bn * cn * n);
	sum += a0;
	an += 1.0;
	bn += 1.0;
	cn += 1.0;
	n += 1.0;
	z = fabs( a0 );
	if( z > max )
		max = z;
	if( sum != 0 )
		t = fabs( a0 / sum );
	else
		t = z;
	}
while( t > stop );

//done:
if (done)
   {
   err = fabs( MACHEP*max /sum );
   
   if (DEBUG)
   	printf(" onef2 cancellation error %.5E\n", err );
   }
//goto xit;
else
   {
error:
   if (DEBUG)
      printf("onef2 does not converge\n");
   
   err = 1.0e38;
   }
//xit:

if (DEBUG)
   printf("onef2( %.2E %.2E %.2E %.5E ) =  %.3E  %.6E\n", a, b, c, x, n, sum);

onef2.err = err;
return(sum);
}



function threef0( a, b, c, x, err )
//double a, b, c, x;
//double *err;
{
var n, a0, sum, t, conv, conv1,
    an, bn, cn, max, z;

an = a;
bn = b;
cn = c;
a0 = 1.0;
sum = 1.0;
n = 1.0;
t = 1.0;
max = 0.0;
conv = 1.0e38;
conv1 = conv;

var error=0;
do
	{
	if( an == 0.0 )
		break;   //goto done;
	if( bn == 0.0 )
		break;   //goto done;
	if( cn == 0.0 )
		break;   //goto done;
	if( (a0 > 1.0e34) || (n > 200) )
	   {
		break;
		error=1; //goto error;
		}
	a0 *= (an * bn * cn * x) / n;
	an += 1.0;
	bn += 1.0;
	cn += 1.0;
	n += 1.0;
	z = fabs( a0 );
	if( z > max )
		max = z;
	if( z >= conv )
		{
		if( (z < max) && (z > conv1) )
			break;   //goto done;
		}
	conv1 = conv;
	conv = z;
	sum += a0;
	if( sum != 0 )
		t = fabs( a0 / sum );
	else
		t = z;
	}
while( t > stop );

//done:

if (!error)
   {
   t = fabs( MACHEP*max/sum );
   if (DEBUG)
   	printf(" threef0 cancellation error %.5E\n", t );
   
   max = fabs( conv/sum );
   if( max > t )
   	t = max;
   if (DEBUG)
   	printf(" threef0 convergence %.5E\n", max );
   // goto xit;
   }
else 
   { 
   //error:
   if (DEBUG)
   printf("threef0 does not converge\n");
   t = 1.0e38;
   }
//xit:

if (DEBUG)
   printf("threef0( %.2E %.2E %.2E %.5E ) =  %.3E  %.6E\n", a, b, c, x, n, sum);

threef0.err = t;
return(sum);
}




var PI=Math.PI;

function struve( v, x )
{
var y, ya, f, g, h, t,
    onef2err, threef0err;

f = floor(v);
if( (v < 0) && ( v-f == 0.5 ) )
	{
	y = jv( -v, x );
	f = 1.0 - f;
	g =  2.0 * floor(f/2.0);
	if( g != f )
		y = -y;
	return(y);
	}
t = 0.25*x*x;
f = fabs(x);
g = 1.5 * fabs(v);
if( (f > 30.0) && (f > g) )
	{
	onef2err = 1.0e38;
	y = 0.0;
	}
else
	{
	y = onef2( 1.0, 1.5, 1.5+v, -t, onef2err );
	onef2err = onef2.err 
	}

if( (f < 18.0) || (x < 0.0) )
	{
	threef0err = 1.0e38;
	ya = 0.0;
	}
else
	{
	ya = threef0( 1.0, 0.5, 0.5-v, -1.0/t, threef0err );
	threef0err = threef0.err;
	}

f = sqrt( PI );
h = pow( 0.5*x, v-1.0 );

if( onef2err <= threef0err )
	{
	g = gamma( v + 1.5 );
	y = y * h * t / ( 0.5 * f * g );
	return(y);
	}
else
	{
	g = gamma( v + 0.5 );
	ya = ya * h / ( f * g );
	ya = ya + yv( v, x );
	return(ya);
	}
}




/* Bessel function of noninteger order
 */

function yv( v, x )
{
var y, t
    n;   // int

y = floor( v );
if( y == v )
	{
	n = v;
	y = yn( n, x );
	return( y );
	}
t = PI * v;
y = (cos(t) * jv( v, x ) - jv( -v, x ))/sin(t);
return( y );
}

/* Crossover points between ascending series and asymptotic series
 * for Struve function
 *
 *	 v	 x
 * 
 *	 0	19.2
 *	 1	18.95
 *	 2	19.15
 *	 3	19.3
 *	 5	19.7
 *	10	21.35
 *	20	26.35
 *	30	32.31
 *	40	40.0
 */
