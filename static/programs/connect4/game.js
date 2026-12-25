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


// The page. The search is in engine.js, his opening book in open6.js.

var canvas, ctx;

var
   cellpx = 60,

   // players
   Human = 1,
   AI    = 2,
   color = ["red","blue"],
   
   // device
   ua,
   isApple,
   isBlitz = false,
   strength = 0,    // AI strength setting: 0 default
   
   debug = false,
   MAXDEPTH,
   maxdepth,
   gameover = false;


function drawGrid()
{
   ctx.clearRect(0, 0, Width*cellpx, Height*cellpx+30);

   ctx.lineWidth = "1";
   ctx.strokeStyle = "gray";
   for (var x=0; x<Width; x++) 
      for (var y=0; y<Height; y++) {
         ctx.beginPath();
         ctx.rect(cellpx*x,cellpx*y,cellpx,cellpx);
         ctx.stroke();
      }
      
   for (var x=0; x<Width; x++) {
      var c = "1234567".charAt(x);
      ctx.font = "13px Arial";
      ctx.fillStyle="#767676";
      ctx.textAlign = "center";
      ctx.fillText(c,cellpx*x+cellpx/2,cellpx*Height+20);
   }
}

function gameInit()
{
   stopThinking();
   drawGrid();
   nplies = 0;
   for (var i=0; i<Width; i++) {
      height[i] = 0;
      for (var j=0; j<Height; j++)
         board[i][j] = 0;
   }
   gameover = false;
   print('Human vs AI. &nbsp; Your move...'); 
}

function on_canvas_click(e)
{
   var rect = canvas.getBoundingClientRect();
   action(Math.floor((e.clientX - rect.left)/cellpx));
}

// The search runs in a worker, so the page never freezes while the AI thinks.
var thinker, thinking = false, timer;

function stopThinking()
{
   clearTimeout(timer);
   if (thinking && thinker) {
      thinker.terminate();
      thinker = null;
   }
   thinking = false;
}

function think(depth, done)
{
   if (!thinker) thinker = new Worker('think.js');
   thinker.onmessage = function(e) { done(e.data); };
   thinker.onerror = function() {
      stopThinking();
      undo();
      print('This browser stopped the AI. Try a lower strength in Settings.');
   };
   thinker.postMessage({moves: moves.slice(0,nplies), depth: depth});
}

function action(x)
{
   if (gameover || thinking || x<0 || x>Width-1 || !canPlay(x)) return;
   console.log('action', x);
   play(x);
   dropStone();
   console.log('moves', soln());
   if (isWon()) {
      gameover=true;
      print("You won in " + nplies + " moves: " + soln());
      markWin(true);
      return;
   } 
   else if (nplies == Size) {
      print("Tie after your move. " + soln());
      gameover=true;
      return;
   }

   // My move
   print("AI computing ...");
   var win,threat;
   var key = soln();
   var opening = (nplies<8 && key in open);
   thinking = true;
   timer = setTimeout(function()
      {
      if (win=winonNext()) {
         x = win-1;
      }
      else if (threat=winonNext(true)) {
         console.log('threat',threat,'detected');
         print('AI threat ' + threat + ' | nplies ' + (nplies+1));
         x = threat-1;
      }
      else if (opening) {
         x = open[key];
         print('AI opening ' + (x--) + ' | nplies ' + (nplies+1));
      }
      else {
         maxdepth = MAXDEPTH[strength][(nplies-1) >> 1];
         // Apple bump for Blitz
         if (isBlitz && isApple && nplies<27) 
            maxdepth += 2;
         think(maxdepth, function(r) {
            nodeCount = r.nodeCount;
            print('AI Move ' + (1+r.x) + ' | nplies ' + (nplies+1) + ' | depth ' + maxdepth + ' | positions ' + commify(nodeCount) + ' |  ' + Math.floor(nodeCount/r.ms) + ' Kpos/sec');
            answer(r.x);
         });
         return;
      }
      answer(x);
   }, !isBlitz && opening ? 1000 : 100);
}

function answer(x)
{
      thinking = false;
      play(x); 
      dropStone();
      console.log('moves', soln());
      if (isWon()) {
         gameover=true;
         print("AI won in " + nplies + " moves: " + soln());
         markWin(true);
      }
      else if (nplies == Size) {
         print("Tie after AI move: " + soln());
         gameover=true;
      }
}

function winonNext(opponent)
{
   if (opponent) nplies++;
   for (var res=0, x = 0; x < Width; x++) // check if player can win next move
      if (canPlay(x)) {
         play(x);
         if (isWon()) {
            back();
            res = x+1;
            break;
         }
         back();
      }
   if (opponent) nplies--;
   return res;
}

function markWin(mark)
{  
   var x = moves[nplies-1];
   var y = height[x] - 1;
   var p = board[x][y];
   var pts=[];
   for (var y=0; y < Height; y++) {
      for (var x=0; x < Width; x++) {
         if (board[x][y] != p) 
            continue;
         if (x <= Width-4 && board[x+1][y] == p && board[x+2][y] == p && board[x+3][y] == p)
            // Winning four to the right
            pts = pts.concat([[x,y],[x+1,y],[x+2,y],[x+3,y]]);
         if (x <= Width-4 && y <= Height-4 && board[x+1][y+1] == p && board[x+2][y+2] == p && board[x+3][y+3] == p)
            // Winning four down and to the right
            pts = pts.concat([[x,y],[x+1,y+1],[x+2,y+2],[x+3,y+3]]);
         if (y <= Height-4 && board[x][y+1] == p && board[x][y+2] == p && board[x][y+3] == p)
            // Winning four down
            pts = pts.concat([[x,y],[x,y+1],[x,y+2],[x,y+3]]);
         if (x >= 3 && y <= Height-4 && board[x-1][y+1] == p && board[x-2][y+2] == p && board[x-3][y+3] == p)
            // Winning four down and to the left
            pts = pts.concat([[x,y],[x-1,y+1],[x-2,y+2],[x-3,y+3]]);
      }
   }
   for (var p of pts) {
      var x=p[0], y=Height-1-p[1];
      ctx.beginPath();
      ctx.arc(x*cellpx+cellpx/2,y*cellpx+cellpx/2,cellpx/8, 0, 2 * Math.PI);
      ctx.closePath();
      ctx.fillStyle = mark ? "white" : color[nplies&1];
      ctx.fill();
   }
}

function dropStone()
{
   var x = moves[nplies-1];
   var y = Height - height[x];
   ctx.beginPath();
   ctx.arc(x*cellpx+cellpx/2,y*cellpx+cellpx/2,cellpx/2-2, 0, 2 * Math.PI);
   ctx.closePath();
   ctx.fillStyle = color[nplies&1];
   ctx.fill();
   ctx.beginPath();
   ctx.arc(x*cellpx+cellpx/2,y*cellpx+cellpx/2,3/5*cellpx/2, 0, 2 * Math.PI);
   ctx.closePath();
   ctx.strokeStyle = 'white';
   ctx.lineWidth = 3;
   ctx.stroke();
   
   // unmark previous stone
   if (nplies < 2) return;
   x = moves[nplies-2];
   y = Height - height[x];
   if (x == moves[nplies-1]) y++;
   ctx.beginPath();
   ctx.arc(x*cellpx+cellpx/2,y*cellpx+cellpx/2,cellpx/2-2, 0, 2 * Math.PI);
   ctx.closePath();
   ctx.fillStyle = color[1-nplies&1];
   ctx.fill();     
}

function undo()
{
   stopThinking();
   if (nplies==0) return;
   if (isWon()) markWin(false);
   if (nplies&1) { // human won, or the AI was still thinking: back human move only.
      var x = moves[nplies-1];
      var y = Height-height[x];
      ctx.clearRect(x*cellpx+1,y*cellpx+1, cellpx-2, cellpx-2);
      back();
      gameover = false;
      if (nplies==0) {
         gameInit();
         return;
      }
      dropStone();
      print("AI move: " + (1+moves[nplies-1]) + '. Your move...');
      return;
   }
   for (var i=0; i<2 && nplies>0; i++) {
      x = moves[nplies-1];
      y = Height-height[x];
      ctx.clearRect(x*cellpx+1,y*cellpx+1, cellpx-2, cellpx-2);
      back();
   }
   if (nplies==0)
      gameInit();
   else {
      gameover = false;
      dropStone();
      print("AI move: " + (1+moves[nplies-1]) + '. Your move...');
   }
}

function soln()
{
   return moves.slice(0,nplies).map(function(i){return i+1}).join('');
}

function print(s)
{
   document.getElementById("score").innerHTML = s;
}

function debug(s)
{
   document.getElementById("debug").innerHTML = s;
}

function sizeApp()
{
   var winWidth = document.documentElement.clientWidth;
   var winHeight = window.innerHeight;

   // The board takes the room there is, across and down.
   // On a phone held sideways, the buttons go beside it.
   var beside = winHeight <= 480 && winWidth > 1.3*winHeight;
   document.documentElement.className = beside ? "beside" : "";
   cellpx = beside ? Math.min(Math.floor((winWidth - 24 - 236) / 7), Math.floor((winHeight - 50) / 6))
                   : Math.min(110, Math.floor((winWidth - 24) / 7), Math.floor((winHeight - 190) / 6));
   cellpx = Math.max(32, cellpx);

   // Draw in the screen's own dots, so the circles are round and sharp
   var dots = window.devicePixelRatio || 1;
   canvas.width  = Math.round(Width*cellpx*dots);
   canvas.height = Math.round((Height*cellpx + 30)*dots);
   canvas.style.width  = Width*cellpx + "px";
   canvas.style.height = Height*cellpx + 30 + "px";
   ctx.setTransform(dots, 0, 0, dots, 0, 0);
   document.documentElement.style.setProperty('--board', Width*cellpx + "px");
}

// The window changed size or the phone was turned: draw the same game again
function resize()
{
   var old = moves.slice(0,nplies);
   sizeApp();
   drawGrid();
   nplies = 0;
   for (var i=0; i<Width; i++) {
      height[i] = 0;
      for (var j=0; j<Height; j++)
         board[i][j] = 0;
   }
   for (var x of old) {
      play(x);
      dropStone();
   }
   if (nplies && isWon()) markWin(true);
}

window.onload = function()
{
   // pickup 'Get' parameters: maxdepth=20&debug=true
   var pos;
   var args = window.location.search.substr(1);
   if (args)
      for (var arg of args.split("&")) {
         var kv = arg.split("=");
         if (kv[0] == "debug")
            debug = (kv[1] == 'true');
         else if (kv[0] == 'maxdepth')
            maxdepth = parseInt(kv[1]);
         else if (kv[0] == 'pos')
            pos = kv[1].split('').map(function(e){return parseInt(e)});
         console.log('setting ' + kv[0] + ' to ' + kv[1]);
      }
   
   canvas = document.getElementById("Canvas");
   ctx = canvas.getContext("2d");
   sizeApp();
   canvas.addEventListener('click', on_canvas_click, false);
   window.addEventListener('resize', resize, false);
   document.addEventListener('keydown', function(e) {  // the numbers under the columns work as keys
      if (e.key >= '1' && e.key <= '7' && !e.ctrlKey && !e.metaKey && !e.altKey) action(e.key - 1);
   }, false);
   
   // device info
   ua = navigator.userAgent.toLowerCase();
   console.log(ua);
   // iPad pro is macintosh not ipad
   isApple = ua.includes('iphone') || ua.includes('ipad') || ua.includes('macintosh');
   
   // set strength to medium for mobile devices
   if (ua.includes('android')) strength=1;
      
   document.getElementsByName('strength')[strength].checked = true;
   console.log('Strength',strength);
   
   // High+   [14,14,16,16,20,22,24,26,25,23,21,19,17,15,13,11, 9, 7, 5, 3, 1],
   // nplies    1  3  5  7  9 11 13 15 17 19 21 23 25 27 29 31 33 35 37 39 41
   MAXDEPTH =[[14,14,16,16,18,20,22,24,25,23,21,19,17,15,13,11, 9, 7, 5, 3, 1],
              [14,14,16,16,16,18,20,22,24,23,21,19,17,15,13,11, 9, 7, 5, 3, 1],
              [10,10,12,12,12,12,14,18,20,20,21,19,17,15,13,11, 9, 7, 5, 3, 1],
              [ 6, 6, 6, 8, 8,10,10,10,12,12,12,12,13,15,13,11, 9, 7, 5, 3, 1]];        
   
   try {
      if (!localStorage.getItem("connect4")) {
         localStorage.setItem("connect4", 1);
         display_settings("block");
      }
   } catch (e) {}  // private windows may refuse to store

   gameInit();

   if (pos) playPos(pos);

}

function playPos(pos)
{
   var last = pos.length&1 ? pos.pop() : 0; // if ends on human move, handle with action(last)
   for (var x of pos) {
      x--;
      if (gameover || !canPlay(x)) return;
      play(x); 
      dropStone();
      if (isWon()) {
         gameover=true;
         print((nplies&1 ? "You" : "AI") + " won in " + nplies + " moves: " + soln());
         markWin(true);
      }
      else if (nplies == Size) {
         print("Tie after " + (nplies&1 ? "your" : "AI") + " move: " + soln());
         gameover=true;
      }
   }
   console.log('last',last);
   if (last--) action(last);
}

function about()
{

   alert('A simple "Connect Four" Game.\n' +
         "Human vs AI\n" +
         "The AI is based on the negamax algorithm with alpha-beta pruning.\n" +
         "Copyright 2020 by turboperl\n\n" +
         "Human (Blue) moves first. AI is Red.\n" +
         "Good luck!"
         );

}

function display_settings(display)
{// display = 'none'|'block'
   document.getElementById('settings').style.display = display;
}

function init_settings()
{  
   var ele = document.getElementsByName('strength'); 
   for (var i = 0; i < ele.length; i++)
      if (ele[i].checked) 
         strength = parseInt(ele[i].value);
   isBlitz = (strength == MAXDEPTH.length-1);
   console.log('Strength',strength);
   display_settings('none');
}
