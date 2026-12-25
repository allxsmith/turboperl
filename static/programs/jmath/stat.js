
function lsfit(x,y,intercept)
{
   if (typeof intercept === 'undefined')
      intercept = true;
   var ycor,ybar,xt,xtx,inv,fitpts,yhat,resid,R2,adjR2,
       f,p,pval,b,coef,t,tp,tpval,seBetaHat,
       sst,sse,ssr,msr,mse,mst,n,df,dfe,dfr;
   
   ybar = matrix.mean(y);
   ycor = matrix.map(y,function(y){return y-ybar});
   sst  = intercept ? matrix.dot(ycor,ycor) : matrix.dot(y,y);
   
   xt = matrix.transpose(x);
   xtx = matrix.mul(xt,x);
   inv = matrix.inv(xtx);
   
   /*
     H = matrix.hat(X);       // H = X inv(X'X) X'
     yhat = matrix.mul(H,y);  // yhat = Hy
     SSR = y'(H-J/n)y
     SSE = y'(I-H)y
     SST = y'(I-J/n)y
     J=matrix.one(X.length,X[0].length)
     A = H.sub(matrix.map(J,function(e){return e/n}));
     ssr = matrix.mul(matrix.transpose(y),matrix.mul(A,y))
   */
   
   b = matrix.mul(inv,matrix.mul(xt,y));
   coef = matrix.flat(b);
   
   //fitpts = pts.map(function(p){return [p[0],coef[0]+coef[1]*p[0]]});
   //plotline(fitpts,context);
   
   yhat = matrix.mul(x,b);
   resid = matrix.sub(y,yhat);
   sse = matrix.dot(resid,resid);
   ssr = sst-sse;
   n = y.length;
   df = intercept ? x.length-1 : x.length;
   dfe = x.length - x[0].length;
   dfr= df-dfe;
   msr = ssr / dfr;
   mse = sse / dfe;
   mst = sst / df;
   R2 = 1 - sse/sst;
   adjR2 = 1 - mse/mst;
   f =  msr / mse;
   pval = 1 - pf(f,dfr,dfe);
   
   seBetaHat = matrix.flat(matrix.diag(inv)).mul(mse).sqrt();
   
   print('    Coef    Estimate  Std. Error  t value  Pr(>|t|)');
   for (var i=0; i<dfr; i++) {
      t = coef[i] / seBetaHat[i];
      tpval = (1-pt(abs(t),dfe)) * 2;
      printf("      b%d %11.5f %11.5f %8.3f  %.5e\n",i,coef[i],seBetaHat[i],t,tpval);
   }
   
   printf("\nResidual standard error: %.3f on %d degrees of freedom\n",Math.sqrt(mse),dfe);
   printf("Multiple R-squared: %.4f, Adjusted R-squared: %.3f\n",R2,adjR2); 
   printf("F-statistic: %.2f on %d and %d DF, p-value: %.5e\n",f,dfr,dfe,pval);

   print('\nAnalysis of Variance Table\n');
   print('Response: y');
   print('          Df    Sum Sq  Mean Sq  F value   Pr(>F)');
   printf("%12d %9.3f %8.3f %8.3f   %.5e\n", dfr,ssr,msr,f,pval);
   printf("Residuals %2d %9.3f %8.3f\n",dfe,sse,mse);
   printf("Total     %2d %9.3f\n\n",df,sst);
}


function chisquare_fit(o,e)
{
/*
Calculates a one-way chi square for list of observed frequencies and returns
the result.  If no expected frequencies are given, the total N is assumed to
be equally distributed across all groups.

Usage:   chisquare(f_obs, f_exp)   f_obs = list of observed cell freq.
Returns: chisquare-statistic, associated p-value
*/
   var n = o.length;             // number of groups
   if (e === undefined)
      e = rep(o.mean(), n);      // create n bins with = freq.
   for (var i=0, chisq=0; i<n; i++)
      chisq += Math.pow(o[i]-e[i],2) / e[i];
   return [chisq, 1-pchisq(chisq, n-1)];
}


function ks_2samp(data1,data2)
{
/*
Computes the Kolmogorov-Smirnof statistic on 2 samples.  From
Numerical Recipies in C, page 493.

Usage:   ks_2samp(data1,data2)   data1,data2 are lists of values for 2 conditions
Returns: KS D-value, associated p-value
*/
   var j1 = 0,
       j2 = 0,
       fn1 = 0,
       fn2 = 0,
       n1 = data1.length,
       n2 = data2.length,
       d = 0,
       d1,d2,dt,
       data1sorted = data1.sortNumber(),
       data2sorted = data2.sortNumber();
   while (j1 < n1 && j2 < n2)
   {
       d1 = data1sorted[j1];
       d2 = data2sorted[j2];
       if (d1 <= d2)
           fn1 = j1++/n1;
       if (d2 <= d1)
           fn2 = j2++/n2;
       dt = fn2 - fn1;
       if (Math.abs(dt) > Math.abs(d))
           d = dt;
   }
   var en = Math.sqrt(n1*n2/(n1+n2));
   var prob = ksprob((en+0.12+0.11/en)*Math.abs(d));
   return [d, prob];
}

function ksprob(alam)
{
/*
 * Computes a Kolmolgorov-Smirnov t-test significance level.  Adapted from
 * Numerical Recipies.

 * Usage:   ksprob(alam)
 */
   var fac = 2,
       sum = 0,
       termbf = 0,
       a2 = -2*alam*alam;
    for (var j=1; j<=200; j++)
    {
        term = fac*Math.exp(a2*j*j);
        sum += term;
        if (Math.abs(term) <= (0.001*termbf) || Math.abs(term) < (1.0e-8*sum))
            return sum;
        fac = -fac;
        termbf = Math.abs(term);
    }
    return 1;             // Get here only if fails to converge.
}


function nCr(n, r)
/*
 *        Algorithm AS 88  Appl. Statist. (1975) Vol.24, No. 3
 *
 *        Generates all possible combinations of n integers, r at at time.
 */
{
   if (r < 1 || r > n) return null;
   var count = 0, nmr = n - r, i=1;
   var x=[], j=new Array(r+1);
       
   j[1] = 1;
   for ( ;; ) {
      if (i != r) {
         ip1 = i + 1;
         for (l = ip1; l<= r; l++)
            j[l] = j[l-1] + 1;
      }
      count++;
      x.push(j.slice(1));
      print(count,j.slice(1));
      i = r;
      for ( ;; ) {
         if (j[i] < nmr + i) break;
         i--;
         if (i <= 0) return x;
      }
      j[i]++;
   }
}
