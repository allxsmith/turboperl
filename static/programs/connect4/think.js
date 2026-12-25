importScripts('engine.js');

onmessage = function(e)
{
   for (var i=0; i<Width; i++) {
      height[i] = 0;
      for (var j=0; j<Height; j++)
         board[i][j] = 0;
   }
   nplies = 0;
   for (var m of e.data.moves) play(m);
   var startTime = new Date().getTime();
   var x = solve(e.data.depth, -(42-nplies), 42-nplies);
   tt = {};
   postMessage({x: x, nodeCount: nodeCount, ms: Math.max(1, new Date().getTime() - startTime)});
}
