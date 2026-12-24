// His pegs.pl of 9 November 2016, moved from Perl to JavaScript line for line.
// Only two things differ: it runs beside the page so the page stays awake, and print sends its lines there.
let win, board, ngames, nwins, count, lines;

function print(s) {
  lines.push(s);
  if (lines.length === 500) flush();
}
function flush() { postMessage({lines}); lines = []; }

onmessage = (e) => {
  // 0
  // 1 2
  // 3 4 5
  // 6 7 8 9
  // a b c d e
  win = []; lines = [];
  board = [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1];
  board[e.data] = 0;
  ngames = 0;
  nwins = 0;
  count = {};
  game(board, win);
  print(`${ngames} total games`);
  print(`${nwins} winning games:`);
  for (const k of Object.keys(count)) print(`${k}, ${count[k]}`);
  flush();
  postMessage({done: true, ngames, nwins});
};

function game(board, win)
{
    const moves = nextmove(board);
    if (moves.length === 0) {
        ngames++;
        if (sum(board) === 1) {
            nwins++;
            print(win.join(' '));
            const first = win[0].split('->')[0];
            const last = win[win.length-1].split('->')[1];
            count[`${first},${last}`] = (count[`${first},${last}`] || 0) + 1;
        }
        return;
    }
    for (let i=0; i<moves.length; i++) {
       const [pos,remove,newpos] = moves[i];
       const b = [...board];
       const w = [...win];
       w.push(`${pos}->${newpos}`);
       [b[pos],b[remove],b[newpos]] = [0,0,1];
       game(b,w);
    }
}

function nextmove(a)
{
   const moves = [];
   for (let pos=0; pos<a.length; pos++) {
      if (!a[pos]) continue;
      if (pos===0) {
         if (a[1] && !a[3]) moves.push([pos,1,3]);
         if (a[2] && !a[5]) moves.push([pos,2,5]);
      }
      else if (pos===1) {
         if (a[3] && !a[6]) moves.push([pos,3,6]);
         if (a[4] && !a[8]) moves.push([pos,4,8]);
      }
      else if (pos===2) {
         if (a[4] && !a[7]) moves.push([pos,4,7]);
         if (a[5] && !a[9]) moves.push([pos,5,9]);
      }
      else if (pos===3) {
         if (a[1] && !a[0]) moves.push([pos,1,0]);
         if (a[6] && !a[10]) moves.push([pos,6,10]);
         if (a[7] && !a[12]) moves.push([pos,7,12]);
         if (a[4] && !a[5]) moves.push([pos,4,5]);
      }
      else if (pos===4) {
         if (a[7] && !a[11]) moves.push([pos,7,11]);
         if (a[8] && !a[13]) moves.push([pos,8,13]);
      }
      else if (pos===5) {
         if (a[2] && !a[0]) moves.push([pos,2,0]);
         if (a[9] && !a[14]) moves.push([pos,9,14]);
         if (a[4] && !a[3]) moves.push([pos,4,3]);
         if (a[8] && !a[12]) moves.push([pos,8,12]);
      }
      else if (pos===6) {
         if (a[3] && !a[1]) moves.push([pos,3,1]);
         if (a[7] && !a[8]) moves.push([pos,7,8]);
      }
      else if (pos===7) {
         if (a[4] && !a[2]) moves.push([pos,4,2]);
         if (a[8] && !a[9]) moves.push([pos,8,9]);
      }
      else if (pos===8) {
         if (a[4] && !a[1]) moves.push([pos,4,1]);
         if (a[7] && !a[6]) moves.push([pos,7,6]);
      }
      else if (pos===9) {
         if (a[5] && !a[2]) moves.push([pos,5,2]);
         if (a[8] && !a[7]) moves.push([pos,8,7]);
      }
      else if (pos===10) {
         if (a[6] && !a[3]) moves.push([pos,6,3]);
         if (a[11] && !a[12]) moves.push([pos,11,12]);
      }
      else if (pos===11) {
         if (a[7] && !a[4]) moves.push([pos,7,4]);
         if (a[12] && !a[13]) moves.push([pos,12,13]);
      }
      else if (pos===12) {
         if (a[11] && !a[10]) moves.push([pos,11,10]);
         if (a[13] && !a[14]) moves.push([pos,13,14]);
         if (a[7] && !a[3]) moves.push([pos,7,3]);
         if (a[8] && !a[5]) moves.push([pos,8,5]);
      }
      else if (pos===13) {
         if (a[12] && !a[11]) moves.push([pos,12,11]);
         if (a[8] && !a[4]) moves.push([pos,8,4]);
      }
      else if (pos===14) {
         if (a[13] && !a[12]) moves.push([pos,13,12]);
         if (a[9] && !a[5]) moves.push([pos,9,5]);
      }
   }
   return moves;
}

function sum(a)
{
    let n=0;
    for (const x of a) n += x;
    return n;
}
