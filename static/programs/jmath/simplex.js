

/******************************************************************
  ------------------------------------------------------------------
  Minimization of a function of several variables by the
  simplex method of Nelder and Mead
  ------------------------------------------------------------------
  Input parameters  : Func    = objective function
                      X       = initial starting point
                      MaxIter = maximum number of iterations
                      Tol     = required precision
                      Verbose = optional, default=false 
  ------------------------------------------------------------------
  Output parameters : X       = minimum point
                      F_min   = function value at minimum
  ------------------------------------------------------------------
  The function MathErr returns one of the following codes:

     OptOk      = no error
     OptNonConv = non-convergence
  ------------------------------------------------------------------

 ******************************************************************/


/*
   Rosenbrock function
   rosen = function(x,y){ (1-x)^2 + 100 *(y-x^2)^2 }
*/

// rosen = function(x) { return (Math.pow(1-x[0],2) + 100 * Math.pow(x[1]-x[0]*x[0],2)) }
// Simplex(rosen,[0.1,0.1],100,1e-7);


function Simplex(Func,      // function to be minimized
                 X,         // initial vertex
                 MaxIter,   // maximum iterations
                 Tol,       // distance between vertices for convergence
                 Verbose)   // optional, default=false
{
  var
    N = X.length,  // dimension (number variables in Func), index of last vertex
    Step=1.50,     // Step used to construct the initial simplex
    P = [],        // array of N+1 points
    F = [],        // array of N+1 function values
    P0 = [],       // centroid point
    Pr = [],       // reflected point
    Pe = [],       // expanded point
    Pc = [],       // contraction point
    Yc,Yr,Ye,      // function values
    Iter=1,        // Iteration count
    Corr, MaxCorr, // Corrections
    sum,           // 
    F_min;         // function value at minimum

    // Quit if no iteration required
    if (MaxIter < 1)
    {
        print('No iterations:  Func(['+X+']) = ' + Func(X));
        return [Func(X),X];
    }

    if (Verbose)
    {
        print('Simplex');
        print('Iter         F         Point');
    }

    // Construct initial simplex
    for (var i=0; i<=N; i++)
    {
      P[i] = [];
      for (var j=0; j<N; j++)
         P[i][j] = X[j];
    }
    for (var i=0; i<N; i++)
      P[i][i] *= Step;

    // Evaluate function at each vertex
    for (var i=0; i<=N; i++)
       F[i] = Func(P[i]);

    // Sort vertices from lowest to highest
    //  function values, i.e. "best" and "worst" vertices
    P.sort(function(a,b){return Func(a)-Func(b)});
    F.sortNumber();

    do
    {
      if (Verbose)
        print('Iter:'+Iter + '     min: '+ F[0] + '    ' + '['+P[0]+']' );

      // Find centroid of points other than P(N)
      for (j=0; j<N; j++)
      {
          for (i=0,sum=0; i<N; i++)
             sum += P[i][j];
          P0[j] = sum / N;
      }

      // compute reflected point, Pr
      for (j=0; j<N; j++)
        Pr[j] = 2.0 * P0[j] - P[N][j];
      Yr = Func(Pr);

      // if reflection point better than second worst, but not better than best 
      if (F[0] <= Yr && Yr < F[N-1])
      {
         UpdateSimplex(Yr,Pr,P,F,N);
         if (Verbose) print('Reflection: ' + Iter);
      }
      // If the reflected point is the best point so far
      else if (Yr < F[0])
      {
         // compute expansion point, Pe
          for (j=0; j<N; j++)
             Pe[j] = 3.0 * Pr[j] - 2.0 * P0[j];
          Ye = Func(Pe);         
          // If expanded point better than reflected point
          if (Ye < Yr) {
            UpdateSimplex(Ye,Pe,P,F,N);
            if (Verbose) print('Expansion: ' + Iter);
          } else {
            UpdateSimplex(Yr,Pr,P,F,N);
            if (Verbose) print('Reflection: ' + Iter);
          }
      }
      else if (Yr >= F[N-1])
      {
          // compute contraction point, Pc
          for (j=0; j<N; j++)
             Pc[j] = 0.5 * (P0[j] + P[N][j]);
          Yc = Func(Pc);
          // if the contracted point is better than the worst
          if (Yc < F[N]) {
             UpdateSimplex(Yc,Pc,P,F,N);
             if (Verbose) print('Contraction: ' + Iter);
          } else {
             // replace all but the best with a reduction
             if (Verbose) print('Reduction: ' + Iter);
             for (var i=1; i<=N; i++)
                for (var j=0; j<N; j++)
                   P[i][j] = 0.5 * (P[i][j] + P[0][j]);
          }
      }

      // Sort vertices from lowest to highest
      //  function values, i.e. "best" and "worst" vertices
      P.sort(function(a,b){return Func(a)-Func(b)});
      F.sortNumber();

      // Test convergence
      MaxCorr = 0.0;
      for (var j=0; j<N; j++)
      {
          Corr = Math.abs(P[N][j] - P[0][j]);
          if (Corr > MaxCorr) MaxCorr = Corr;
      }
      Iter++;      
    }
    while (MaxCorr >= Tol && Iter <= MaxIter);

    for (var j=0; j<N; j++)
      X[j] = P[0][j];
    F_min = F[0];

    if (Iter > MaxIter && MaxCorr > Tol)
      print('No convergence. Maximum iterations exceeded.');
    else
      print('Convergence.');
   
    print('Iter:'+Iter + '     min: '+ F[0] + '    ' + '['+P[0]+']' );
    
    return [F_min,X];
}

function UpdateSimplex(Y,Q,P,F,N)
{
// Update "worst" vertex and function value
    F[N] = Y;
    for (var j=0; j<N; j++)
        P[N][j] = Q[j];
}
