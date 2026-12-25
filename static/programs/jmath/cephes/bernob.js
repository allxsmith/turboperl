/* Bernoulli Numbers */

function bernob(n)
{
   var r1,r2,s, tpi=6.283185307179586;
   var bn = new Array(n);
   bn[0]=1.0;
   bn[1]=-0.5;
   bn[2]=1.0/6.0;
   r1=pow(2.0/tpi,2);
   for (var m=4; m<n; m+=2) {
      r1=-r1*(m-1)*m/(tpi*tpi);
      r2=1.0;
      for (var k=2; k<10000; k++) {
         s=pow(1.0/k,m);
         r2=r2+s;
         if (s < 1.0e-15) break;
      }
      bn[m]=r1*r2;
   }
   for (m=3; m<n; m+=2)
      bn[m]=0.0;
   return bn;
}
