function dump_row(i, R) {
   printf("R[%2d] = ", i)
   for (var j=0; j<=i; j++) 
      printf("%17.14f ", R[j])
   printf("\n")
}

function romberg(f,a,b,show,max_steps,acc)
{
   if (show == undefined) show=false
   if (max_steps == undefined) max_steps=100
   if (acc == undefined) acc=1.0e-9

   R1 = new Array(max_steps)  // buffers
   R2 = new Array(max_steps)
   h = b-a
   Rp = R1   // previous row
   Rc = R2  // current row
   Rp[0] = (f(a) + f(b))*h/2    // first trapezoidal step

   if (show) dump_row(0, Rp)

   for (var i=1; i<max_steps; i++) {
      h /= 2
      c = 0
      ep = 1 << (i-1)      // 2^(n-1)
      for (var j=1; j<=ep; j++)
         c += f(a+(2*j-1)*h)
      
      Rc[0] = h*c + .5*Rp[0]     // R(i,0)
      for (var j=1; j<=i; j++) {
         n_k = Math.pow(4, j)
         Rc[j] = (n_k*Rc[j-1] - Rp[j-1])/(n_k-1)      // compute R(i,j)
      }

      // Dump ith column of R, R[i,i] is the best estimate so far
      if (show) dump_row(i, Rc)

      if (i > 1 && fabs(Rp[i-1]-Rc[i]) < acc)
         return Rc[i-1]

      // swap Rp and Rc as we only need the last row
      var tmp = Rp
      Rp=Rc
      Rc=tmp
   }

   return Rp[max_steps-1]     // return our best guess
}
