function horizon(h, r)
{
   if (isNaN(r)) r = 6378137;  // 3963.19 mile
   var b = 0.8279;
   return Math.sqrt( 2 * r * h / b );
}
