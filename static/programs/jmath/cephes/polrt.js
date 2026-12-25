/*							polrt.c
 *
 *	Find roots of a polynomial
 *
 *
 *
 * SYNOPSIS:
 *
 * typedef struct
 *	{
 *	double r;
 *	double i;
 *	}cmplx;
 *
 * double xcof[], cof[];
 * int m;
 * cmplx root[];
 *
 * polrt( xcof, cof, m, root )
 *
 *
 *
 * DESCRIPTION:
 *
 * Iterative determination of the roots of a polynomial of
 * degree m whose coefficient vector is xcof[].  The
 * coefficients are arranged in ascending order; i.e., the
 * coefficient of x**m is xcof[m].
 *
 * The array cof[] is working storage the same size as xcof[].
 * root[] is the output array containing the complex roots.
 *
 *
 * ACCURACY:
 *
 * Termination depends on evaluation of the polynomial at
 * the trial values of the roots.  The values of multiple roots
 * or of roots that are nearly equal may have poor relative
 * accuracy after the first root in the neighborhood has been
 * found.
 *
 */

/*							polrt	*/
/* Complex roots of real polynomial */
/* number of coefficients is m + 1 ( i.e., m is degree of polynomial) */

/*
typedef struct
	{
	double r;
	double i;
	}cmplx;
*/

/* example: roots of x^2-1
   polrt( [-1,0,1] ).forEach(function(x){printf("%f %fi",x.r,x.i)});
*/

function polrt( xcof )
{
var p, q;
var i, j, nsav, n, n1, n2, nroot, iter, retry;
var final;
var mag, cofj;
var x0={}, x={}, xsav={}, dx={}, t={}, t1={}, u={}, ud={};  // cmplx
var goto;
var m = xcof.length-1;
var cof = new Array(m+1);
var root = new Array(m+1);
 
      final = 0;
      n = m;
      if( n <= 0 )
      	return(1);
      if( n > 36 )
      	return(2);
      if( xcof[m] == 0.0 )
      	return(4);
      
      n1 = n;
      n2 = n;
      nroot = 0;
      nsav = n;
      q = 0;   // q =&xcof[0];
      p = n;   // p = &cof[n];
      for( j=0; j<=nsav; j++ )
      	cof[p--] = xcof[q++];	/*	cof[ n-j ] = xcof[j];*/
      xsav.r = 0.0;
      xsav.i = 0.0;
      
      goto='nxtrut';

 while (true) {
 main: {
 switch (goto) {     
 case 'nxtrut':
      x0.r = 0.00500101;
      x0.i = 0.01000101;
      retry = 0;
      
 case 'tryagn':
      retry += 1;
      x.r = x0.r;
      
      x0.r = -10.0 * x0.i;
      x0.i = -10.0 * x.r;
      
      x.r = x0.r;
      x.i = x0.i;
      
 case 'finitr':
      iter = 0;
      
      while( iter < 500 )
      {
      u.r = cof[n];
      if( u.r == 0.0 )
      	{		/* this root is zero */
      	x.r = 0;
      	n1 -= 1;
      	n2 -= 1;
      	goto='zerrut'; break main;
      	}
      u.i = 0;
      ud.r = 0;
      ud.i = 0;
      t.r = 1.0;
      t.i = 0;
      p = n-1;   // p = &cof[n-1];
      for( i=0; i<n; i++ )
      	{
      	t1.r = x.r * t.r  -  x.i * t.i;
      	t1.i = x.r * t.i  +  x.i * t.r;
      	cofj = cof[p--];		/* evaluate polynomial */
      	u.r += cofj * t1.r;
      	u.i += cofj * t1.i;
      	cofj = cofj * (i+1);	/* derivative */
      	ud.r += cofj * t.r;
      	ud.i -= cofj * t.i;
      	t.r = t1.r;
      	t.i = t1.i;
      	}
      
      mag = ud.r * ud.r  +  ud.i * ud.i;
      if( mag == 0.0 )
      	{
      	if( !final ) {
      	   goto='tryagn';
           break main;
        }
      	x.r = xsav.r;
      	x.i = xsav.i;
      	goto='findon'; break main;
      	}
      dx.r = (u.i * ud.i  -  u.r * ud.r)/mag;
      x.r += dx.r;
      dx.i = -(u.r * ud.i  +  u.i * ud.r)/mag;
      x.i += dx.i;
      if( (fabs(dx.i) + fabs(dx.r)) < 1.0e-6 ) {
      	goto='lupdon';
        break main;
      }
      iter += 1;
      }	/* while iter < 500 */
      
      if( final ) {
      	goto='lupdon';
        break main;
      }
      if( retry < 5 ) {
      	goto='tryagn';
        break main;
      }
      return(3);
      
 case 'lupdon':
      /* Swap original and reduced polynomials */
      q = nsav;   // q = &xcof[nsav];
      p = 0;      // p = &cof[0];
      for( j=0; j<=n2; j++ )
      	{
      	cofj = xcof[q];
      	xcof[q--] = cof[p];
      	cof[p++] = cofj;
      	}
      i = n;
      n = n1;
      n1 = i;
      
      if( !final )
      	{
      	final = 1;
      	if( fabs(x.i/x.r) < 1.0e-4 )
      		x.i = 0.0;
      	xsav.r = x.r;
      	xsav.i = x.i;
      	goto='finitr'; break main;	/* do final iteration on original polynomial */
      	}
      
 case 'findon':
      final = 0;
      if( fabs(x.i/x.r) >= 1.0e-5 )
      	{
      	cofj = x.r + x.r;
      	mag = x.r * x.r  +  x.i * x.i;
      	n -= 2;
      	}

 case 'zerrut':   /* root is real */
      if( fabs(x.i/x.r) < 1.0e-5 )
        {
      	x.i = 0;
      	cofj = x.r;
      	mag = 0;
      	n -= 1;
      	}
      /* divide working polynomial cof(z) by z - x */
      p = 1;   // p =&cof[1];
      cof[p] += cofj * cof[p-1];
      for( j=1; j<n; j++ )
      	{
      	cof[p+1] += cofj * cof[p]  -  mag * cof[(p-1)];
      	p++;
      	}
      
 case 'setrut':
      root[nroot++] = {r:x.r, i:x.i};
      if( mag != 0.0 )
      	{
      	x.i = -x.i;
      	mag = 0;
      	goto='setrut';	break main; /* fill in the complex conjugate root */
      	}
      if( n > 0 ) {
      	goto='nxtrut';
        break main;
      }
      return(root);
 } //switch
 } // main
 } //while
}