/*                     polevl.c
 *                     p1evl.c
 *
 *   Evaluate polynomial
 *
 *
 *
 * SYNOPSIS:
 *
 * int N;
 * var x, y, coef[N+1], polevl[];
 *
 * y = polevl( x, coef, N );
 *
 *
 *
 * DESCRIPTION:
 *
 * Evaluates polynomial of degree N:
 *
 *                     2          N
 * y  =  C  + C x + C x  +...+ C x
 *        0    1     2          N
 *
 * Coefficients are stored in reverse order:
 *
 * coef[0] = C  , ..., coef[N] = C  .
 *            N                   0
 *
 *  The function p1evl() assumes that coef[N] = 1.0 and is
 * omitted from the array.  Its calling arguments are
 * otherwise the same as polevl().
 *
 *
 * SPEED:
 *
 * In the interest of speed, there are no checks for out
 * of bounds arithmetic.  This routine is used by most of
 * the functions in the library.  Depending on available
 * equipment features, the user may wish to rewrite the
 * program in microcode or assembly language.
 *
 */

/*
Cephes Math Library Release 2.1:  December, 1988
Copyright 1984, 1987, 1988 by Stephen L. Moshier
Direct inquiries to 30 Frost Street, Cambridge, MA 02140
*/


function polevl( x, coef, N )
{
   var ans, i, j=0;
   
   ans = coef[j++];
   i = N;
   
   do
      ans = ans * x  +  coef[j++];
   while( --i );
   
   return( ans );
}

/*                     p1evl()   */
/*                                          N
 * Evaluate polynomial when coefficient of x  is 1.0.
 * Otherwise same as polevl.
 */

function p1evl( x, coef, N )
{
   var ans, j=0, i;
   
   ans = x + coef[j++];
   i = N-1;
   
   do
      ans = ans * x  + coef[j++];
   while( --i );
   
   return( ans );
}


/*                     ratevl()   */
/* Evaluate a rational function. 
 *
 * Sources:
 * [1] Holin et. al., "Polynomial and Rational Function Evaluation",
 *     http://www.boost.org/doc/libs/1_61_0/libs/math/doc/html/math_toolkit/roots/rational.html
 *
 * returns double
 * args: double x, double num[], int M, double denom[], int N
 */

function ratevl(x, num, M, denom, N)
{
   var i, dir;
   var y, num_ans, denom_ans;
   var p;

   if (fabs(x) > 1)
      {
	   /* Evaluate as a polynomial in 1/x. */
	   dir = -1;
	   p = M;
	   y = 1 / x;
      }
   else
      {
	   dir = 1;
	   p = 0;
	   y = x;
      }

   /* Evaluate the numerator */
   num_ans = num[p];
   p += dir;
   for (i = 1; i <= M; i++)
      {
	   num_ans = num_ans * y + num[p];
	   p += dir;
      }

   /* Evaluate the denominator */
   if (fabs(x) > 1)
      {
	   p = N;
      }
    else
      {
	   p = 0;
      }
    
   denom_ans = denom[p];
   p += dir;
   for (i = 1; i <= N; i++)
      {
	   denom_ans = denom_ans * y + denom[p];
   	p += dir;
      }

   if (fabs(x) > 1)
      {
	   i = N - M;
	   return pow(x, i) * num_ans / denom_ans;
      }
    else
      {
	   return num_ans / denom_ans;
      }
   
}
