function fzero(f, xa, xb, tol, iter)
{
   return bisect(f, xa, xb, tol, iter);
}


/* based on bisect written by Charles Harris charles.harris@sdl.usu.edu */
function bisect(f, xa, xb, tol, iter)
{
   var dm,xm,fm,fa,fb;

   if (arguments.length<3) {
      print('usage: bisect(fn,x0,x1,tol=1e-10,maxiter=100)');
      return NaN;
   }
   if (isNaN(tol)) tol=1e-10;
   if (isNaN(iter)) iter=100;
   fa = f(xa);
   fb = f(xb);
   if (fa == 0) return xa;
   if (fb == 0) return xb;
   if (fa*fb > 0) {
      warn("xa and xb have the same sign\n");
      return NaN;
   }
   if (tol <= 0) {
      warn("non-positive tol value\n");
      return NaN;
   } 
   dm = xb - xa;
   while (iter--) {
      dm *= .5;
      xm = xa + dm;
      fm = f(xm);
      if (fm*fa >= 0)
          xa = xm;
      if (fm == 0 || Math.abs(dm) < tol)
          return xm;
   }
   warn("iter exceeded: bisect");
   return xm;
}
