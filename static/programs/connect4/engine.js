// A "Connect Four" Game.
// Human vs AI.
//
// This AI plays a strong game.
// The software is copyright (c) 2019-2020 by
// turboperl
//
// This notice must not be removed.
// This software must not be sold for profit.
// You may redistribute if your distributees have the
// same rights and restrictions.


// The board and the search. The page and the worker (think.js) both load this file.

var
   Width  = 7,
   Height = 6,
   Size   = Width*Height,
   
   board = [[0,0,0,0,0,0],
            [0,0,0,0,0,0],
            [0,0,0,0,0,0],
            [0,0,0,0,0,0],
            [0,0,0,0,0,0],
            [0,0,0,0,0,0],
            [0,0,0,0,0,0]],
           
   height = Array(Width),           
   moves  = Array(Size),
   nplies = 0,

   nodeCount,

   // Transposition Table
   tt = {},     // transposition table
   ttCount=0,
   ttSize = 1<<23,
   LOWERBOUND = 1,
   EXACT      = 2,
   UPPERBOUND = 3;


function ttHash()
{  // hashes the current board
   var hash = '';
   for (var b of board)
      for (var c of b)
         hash += c;
   return hash;
}

function canPlay(n)
{
  return height[n] < Height;
}

function play(n)
{
  board[n][height[n]++] = 1 + (nplies&1);
  moves[nplies++] = n;
}

function back()
{ 
   var n = moves[--nplies];
   board[n][--height[n]] = 0;
}

function isWon() 
{
   var x = moves[nplies-1];
   var y = height[x] - 1;
   var p = board[x][y];
   if (y >= 3 && board[x][y - 3] == p && board[x][y - 2] == p && board[x][y - 1] == p)
      return true;
   for (var dy = -1; dy <= 1; dy++) {
      var n = 3;
      for (var dx = 1; n && x + dx < 7 && y + dx * dy < 6 && y + dx * dy >= 0; dx++)
         if (board[x + dx][y + dx * dy] == p) n--; else break;
      for (var dx = -1; n && x + dx >= 0 && y + dx * dy < 6 && y + dx * dy >= 0; dx--)
         if (board[x + dx][y + dx * dy] == p) n--; else break;
      if (n == 0)
         return true;
   }
   return false;
}

function solve(depth,alpha,beta)
{
   nodeCount = 1;
   tt = {};
   ttCount = 0;
   var pos = [];
   for (var x = 0; x < Width; x++) // check if current player can win next move
      if (canPlay(x)) {
         play(x);
         if (isWon()) {
            back();           
            return x;
         }
         if (nplies == Size) { // check for draw game
            back();
            return x;
         }
         back();
      }
      
   for (var x = 0; x < Width; x++)
      if (canPlay(x)) {
         play(x);
         pos.push({'x': x+1, 'score': -negamax(depth-1, -beta, -alpha)});
         console.log(pos[pos.length-1]);
         back();
      }

   var bestScore = -Infinity;
   for (var i=pos.length; i--; )
      if (bestScore < pos[i].score)
         bestScore = pos[i].score;
   for (var cols=[], i=pos.length; i--; )
      if (pos[i].score == bestScore)
         cols.push(pos[i].x-1);
  
   var bestMove = cols[Math.floor(Math.random()*cols.length)];
   console.log('bestMove', bestMove+1, 'bestScore', bestScore);
   console.log('Table size', commify(ttCount), 'nodes')
   return bestMove;

}

function negamax(depth, alpha, beta)
{

   nodeCount++;
   var alphaOrig = alpha;
   
   var value = Math.floor((Size+1 - nplies)/2), score=0;
   
   if (depth == 0)
      return value;
 
   for (var x = 0; x < Width; x++) // check if current player can win next move
      if (canPlay(x)) {
         play(x);
         if (isWon())
            score += value;
         back();
      }
      
   if (score > 0)
      return score;
   if (nplies == Size-1)  // check for draw game
      return 0;

  /* Transposition Table Lookup; node is the lookup key for ttEntry */
   var node = ttHash();  // hash the current board 
   var ttEntry = tt[node];
   if (ttEntry && ttEntry.depth >= depth) {
      if (ttEntry.flag == EXACT)
         return ttEntry.value;
      else if (ttEntry.flag == LOWERBOUND)
         alpha = Math.max(alpha, ttEntry.value);
      else if (ttEntry.flag == UPPERBOUND)
         beta = Math.min(beta, ttEntry.value);

      if (alpha >= beta)
         return ttEntry.value;
   }
   
   var value= -Infinity;
   for (var x of [3,2,4,1,5,0,6])   // center outwards produces much faster execution
      if (canPlay(x)) {
         play(x);
         value = Math.max(value,-negamax(depth-1, -beta, -alpha));
         back();
         alpha = Math.max(value,alpha);
         if (alpha >= beta) break;
      }

   if (ttCount < ttSize) {
      ttCount++;
      var ttEntry = {};
      ttEntry.value = value;
      if (value <= alphaOrig)
         ttEntry.flag = UPPERBOUND;
      else if (value >= beta)
         ttEntry.flag = LOWERBOUND;
      else
         ttEntry.flag = EXACT;
      ttEntry.depth = depth;
      tt[node] = ttEntry;
   }
   
   return value;
}

function commify(x,dec) 
{
   var scommify = function(s) {
      var n = s.length;
      return (n <= 3) ? s : scommify(s.substr(0,n-3))+ ',' + s.substr(n-3,3);
   }
   if (typeof x === 'string')
      x = parseFloat(x);
   else if (x==Infinity || x==-Infinity)
      return x;
   if (!dec)
      return scommify(x.toFixed(0));
	var s = x.toFixed(dec).split('.');
	var x1 = s[0];
	var x2 = s.length > 1 ? '.' + s[1] : '';
	return scommify(x1) + x2;
}
