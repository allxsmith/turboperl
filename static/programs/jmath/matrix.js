
var matrix = {
 
  /**
   * Calculate the inverse of a square matrix.
   *
   * Syntax:
   *
   *     matrix.inv(x)
   *
   * Examples:
   *
   *     matrix.inv([[1, 2], [3, 4]]);  // returns [[-2, 1], [1.5, -0.5]]
   *     matrix.inv(4);                 // returns 0.25
   *     1 / 4;                         // returns 0.25
   *
   * See also:
   *
   *     det, transpose
   */

   inv: function(X)
   {
      var rows = X.length,
          cols = X[0].length;
      var r, s, f, value, temp;
      
      if (rows != cols) {
         warn('matrix.inv: Matrix must be square');
         return null;
      }
      
      if (rows == 1) {
         // this is a 1 x 1 matrix
         value = X[0][0];
         if (value == 0)
            warn('matrix.inv: Cannot calculate inverse, determinant is zero');
         return [[
            1 / value
         ]];
      }
      else if (rows == 2) {
         // this is a 2 x 2 matrix
         var d = X[0][0] * X[1][1] - X[0][1] * X[1][0]; // math.det(X);
         if (d == 0)
            warn('matrix.inv: Cannot calculate inverse, determinant is zero');
         return [
            [  X[1][1]/d, -X[0][1]/d ],
            [ -X[1][0]/d,  X[0][0]/d ]
         ];
      }
      else {
         // this is a matrix of 3 x 3 or larger
         // calculate inverse using gauss-jordan elimination
         //      http://en.wikipedia.org/wiki/Gaussian_elimination
         //      http://mathworld.wolfram.com/MatrixInverse.html
         //      http://math.uww.edu/~mcfarlat/inverse.htm
         
         // make a copy of the matrix
         var A = this.copy(X);
      
         // create an identity matrix which in the end will contain the
         // matrix inverse
         var B = this.eye(rows);
         
         // loop over all columns, and perform row reductions
         for (var c = 0; c < cols; c++) {
            // element Acc should be non zero. if not, swap content
            // with one of the lower rows
            r = c;
            while (r < rows && A[r][c] == 0) {
               r++;
            }
            if (r == rows || A[r][c] == 0) {
               warn('matrix.inv: Cannot calculate inverse, determinant is zero');
               return this.create(rows,rows,function(e){return Infinity});
            }
            if (r != c) {
               temp = A[c]; A[c] = A[r]; A[r] = temp;
               temp = B[c]; B[c] = B[r]; B[r] = temp;
            }
         
            // eliminate non-zero values on the other rows at column c
            var Ac = A[c],
                Bc = B[c];
            for (r = 0; r < rows; r++) {
               var Ar = A[r],
                   Br = B[r];
               if(r != c) {
                // eliminate value at column c and row r
                  if (Ar[c] != 0) {
                    f = -Ar[c] / Ac[c];
            
                    // add (f * row c) to row r to eliminate the value
                    // at column c
                    for (s = c; s < cols; s++)
                      Ar[s] = Ar[s] + f * Ac[s];
                    for (s = 0; s < cols; s++)
                      Br[s] +=  f * Bc[s];
                  }
               }
               else {
                  // normalize value at Acc to 1,
                  // divide each value on row r with the value at Acc
                  f = Ac[c];
                  for (s = c; s < cols; s++)
                    Ar[s] /= f;
                  for (s = 0; s < cols; s++)
                    Br[s] /= f;
               }
            }
         }
      return B;
      }
   },
   
   create: function(f, rows, cols)
   {  // f is function or Array
      var res = new Array(rows);

      for (var i=0; i<rows; i++) {
         res[i] = new Array(cols);
         for (var j=0; j<cols; j++)
            res[i][j] = (typeof f==='function') ? f(i,j) : f[cols*i+j];
      }

      return res;
   },

   const: function(c, rows, cols)
   {  
      var res = new Array(rows);

      for (var i=0; i<rows; i++) {
         res[i] = new Array(cols);
         for (var j=0; j<cols; j++)
            res[i][j] = c;
      }

      return res;
   },
   
   subset: function()
   {
      if (arguments.length == 0) {
         warn("usage: matrix.subset(X,c1,c2,..");
         return null;
      }
      var list = Array.from(arguments);
      var X = list.shift();
      return X.map(function(e){return e.select(list)});
   },

   colsel: function()
   {
      if (arguments.length == 0) {
         warn("usage: matrix.subset(X,c1,c2,..");
         return null;
      }
      var list = Array.from(arguments);
      var X = list.shift();
      return X.map(function(e){return e.select(list)});
   },

   rowsel: function()
   {
      if (arguments.length == 0) {
         warn("usage: matrix.subset(X,r1,r2,..");
         return null;
      }
      var list = Array.from(arguments);
      var X = list.shift();
      return X.select(list);
   },

   cbind: function(X,Y)
   {
      // X is nxm, Y is nxr, cbind(X,Y) is nx(m+r)
      var n=X.length,  m=X[0].length, r=Y[0].length;
      if (X.length != Y.length) {
         warn('matrix.cbind: matrices not conformable.');
         return null;
      }
      var M = new Array(n);
      for (var i=0; i<n; i++) {
         M[i] = new Array(m+r);
         for (var j=0; j<m+r; j++)
            M[i][j] = (j<m) ? X[i][j] : Y[i][j-m];
      }
      return M;
   },
   
   rbind: function(X,Y)
   {
      // X is nxm, Y is rxm, rbind(X,Y) is (n+r)xm
      if (X[0].length != Y[0].length) {
         warn('matrix.rbind: matrices not conformable.');
         return null;
      }
      return X.concat(Y);
   },
    
   map: function(X,f)
   {
      var rows=X.length, cols=X[0].length;
      var res = new Array(rows);

      for (var i=0; i<rows; i++)
         res[i] = X[i].map(f);
      return res;
   },

   hat: function(x)
   { // returns hat: X inv(X'X) X'
      var xt = this.transpose(x),
         xtx = this.mul(xt,x),
         inv = this.inv(xtx);
      return this.mul(x,this.mul(inv,xt))
   },

   copy: function(X)
   {
      return X.map(function(e){return e});
   },

   eye: function(n) { return this.create(function(a,b){return (a==b) ? 1: 0},n,n) },
   zero: function(rows,cols) { return this.create(function(a,b){return 0}),rows,cols },
   one: function(rows,cols) { return this.create(function(a,b){return 1},rows,cols) },
   rand: function(rows,cols) { return this.create(function(a,b){return Math.random},rows,cols) },
   
   symmetric: function(X)
   {
      if (X.length != X[0].length)
         return false;
      for (var row=0, n=X.length; row<n; row++) {
         for (var col=0; col<n; col++)
            if (X[row][col] != X[col][row])
               return false;
      }
      return true;
   },

   transpose: function(X) 
   {
      var rows=X[0].length, cols=X.length;
      var res = new Array(rows);
      for (var i=0; i<rows; i++) {
         res[i] = new Array(cols);
         for (var j=0; j<cols; j++)
            res[i][j] = X[j][i];
      }
      return res;
   },

   mul: function(X,Y)
   {
      // X is nxm matrix
      // Y is mxr matrix
      // XY is nxr
      var n = X.length,
          m = X[0].length,
          r = Y[0].length;
      if (m != Y.length) {
         warn('this.mul: matrices not conformable.');
         return null;
      }
      var M = new Array(n);
      for (var i=0; i<n; i++) {
         M[i] = new Array(r);
         for (var j=0; j<r; j++) {
            for (var k=0, sum=0; k<m; k++)
               sum += X[i][k] * Y[k][j];
            M[i][j] = sum;
         }
      }
      return M;
   },

   add: function(X,Y)
   {
      if (typeof Y === 'number') {
         var num = Y;
         Y = [];
         for (var i=X.length; i--; )
            Y.push(rep(num,X[0].length));
      }
      var rows = X.length,
          cols = X[0].length;
      if (rows != Y.length || cols != y[0].length) {
         warn('this.add: matrices not conformable.');
         return null;
      }
      var M = new Array(rows);
      for (var r=0; r<rows; r++) {
         M[r]=new Array(cols);
         for (var c=0; c<cols; c++)
            M[r][c] = X[r][c] + Y[r][c];
      }
      return M;
   },

   sub: function(X,Y)
   {
      if (typeof Y === 'number') {
         var num = Y;
         Y = [];
         for (var i=X.length; i--; )
            Y.push(rep(num,X[0].length));
      }
      var rows = X.length,
          cols = X[0].length;
      if (rows != Y.length || cols != Y[0].length) {
         warn('this.sub: matrices not conformable.');
         return null;
      }
      var M = new Array(rows);
      for (var r=0; r<rows; r++) {
         M[r]=new Array(cols);
         for (var c=0; c<cols; c++)
            M[r][c] = X[r][c] - Y[r][c];
      }
      return M;
   },

   dot: function(X,Y)
   {
      var rows = X.length,
          cols = X[0].length;
      if (rows != Y.length || cols != Y[0].length) {
         warn('matrix.dot: matrices not conformable.');
         return NaN;
      }
      for (var r=0,sum=0; r<rows; r++)
         sum += X[r].dot(Y[r]);
      return sum;
   },

   sum: function(X)
   {
      var rows = X.length;
      for (var r=0,sum=0; r<rows; r++)
         sum += X[r].sum();
      return sum;
   },

   mean: function(X)
   {
      return this.sum(X)/(X.length*X[0].length);
   },

   diag: function(X)
   { // return the diagonal of matrix
      var a = new Array(X.length);
      for (var i=0; i<X.length; i++)
         a[i] = X[i][i]; 
      return a;
   },

   trace: function(X)
   {
      var rows = Math.min(X.length,X[0].length);
      for (var r=0,sum=0; r<rows; r++)
         sum += X[r][r];
      return sum;
   },

   flat: function(X)
   {
      return X.flat();
   },

   dim: function(X)
   {
      return [X.length,X[0].length];
   },
   
   lsfit: function(y,X)
   { // least squares fit for model: Y=XB
     // y is nx1, x is nxp, bhat is px1
   var xt = this.transpose(X);
   var xtx = this.mul(xt,X)
   var inv = this.inv(xtx);
   var bhat = this.mul(this.mul(inv,xt),y)
   return bhat;
   },
   
  /*
   * Calculate the determinant of a matrix.
   *
   * Syntax:
   *
   *    matrix.det(x)
   *
   * Examples:
   *
   *    matrix.det([[1, 2], [3, 4]]); // returns -2
   *
   *    var A = [
   *      [-2, 2, 3],
   *      [-1, 1, 3],
   *      [2, 0, -1]
   *    ]
   *    matrix.det(A); // returns 6
   *
   */

   det: function(X)
   {
      var rows = X.length,
          cols = X[0].length;
        
      if (rows != cols) {
         warn('matrix.det: Matrix must be square');
         return NaN;
      }
      if (rows == 1) {
         // this is a 1 x 1 matrix
         return X[0][0];
      }
      if (rows == 2) {
         // this is a 2 x 2 matrix
         // the determinant of [a11,a12;a21,a22] is det = a11*a22-a21*a12
         return X[0][0] * X[1][1] - X[1][0] * X[0][1];
      }
      
      // this is an n x n matrix
      var compute_mu = function (X) {
         var i, j;
         
         // Compute the matrix with zero lower triangle, same upper triangle,
         // and diagonals given by the negated sum of the below diagonal
         // elements.
         var mu = new Array(X.length);
         var sum = 0;
         for (i = 1; i < X.length; i++)
            sum += X[i][i];
         
         for (i = 0; i < X.length; i++) {
            mu[i] = new Array(X.length);
            mu[i][i] = -sum;
         
            for (j = 0; j < i; j++)
               mu[i][j] = 0;
         
            for (j = i + 1; j < X.length; j++)
               mu[i][j] = X[i][j];
         
            if (i+1 < X.length)
               sum -= X[i + 1][i + 1];
         }
         
         return mu;
      };
      
      var fa = X;
      for (var i = 0; i < rows - 1; i++)
         fa = this.mul(compute_mu(fa), X);
      
      return (rows % 2) ? fa[0][0] : -fa[0][0];
   }

 
};
