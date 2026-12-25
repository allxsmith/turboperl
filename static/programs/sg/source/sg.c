// His benchmark as he compiled it in March 2022. For the web, build.sh sets a table of 8388593 entries,
// one of the sizes he lists below, because the one he used needs 2 GB of memory.

#include "game.c"
#include <sys/time.h>
#include <sys/resource.h>

#define LOCKSIZE 26
#define TRANSIZE 268435399
// should be a prime no less than about 2^{SIZE1-LOCKSIZE}, e.g.
// 4194301,8306069,8388593,15999961,33554393,67108859,134217689,268435399
#define LOWERBOUND 1
#define EXACT 2
#define UPPERBOUND 3
#define UBOUND 1000

uint64 millisecs()
{
  struct rusage rusage;
  getrusage(RUSAGE_SELF,&rusage);
  return rusage.ru_utime.tv_sec * 1000 + rusage.ru_utime.tv_usec / 1000;
}
int min(int x, int y) { return x<y ? x : y; }
int max(int x, int y) { return x>y ? x : y; }

typedef struct {
  unsigned int lock;
  char value;
  char flag;
  char depth;
} ttentry;

ttentry *tt;
uint64 nodes, msecs, ttCount;

void tt_init()
{
  tt = (ttentry *)calloc(TRANSIZE, sizeof(ttentry));
  if (!tt) {
    printf("Failed to allocate %lu bytes\n", TRANSIZE*sizeof(ttentry));
    exit(0);
  }
}

int negamax(int depth, int alpha, int beta)
{
   nodes++;
   int alphaOrig = alpha;
   
   int score = (SIZE+1 - nplies)/2, value=0;
   
   if (depth == 0)
      return score;
 
   for (int x = 0; x < WIDTH; x++) // check if current player can win next move
      if (canPlay(x)) {
         makemove(x);
         if (iswon())
            value += score;
         backmove();
      }
      
   if (value > 0)
      return value;
   if (nplies == SIZE-1)  // check for draw game
      return 0;
      
 /* Transposition Table Lookup */
   bitboard htemp = positioncode();
   unsigned int lock = (unsigned int)(htemp >> (SIZE1-LOCKSIZE));
   unsigned int ttindex = (unsigned int)(htemp % TRANSIZE);
   ttentry entry = tt[ttindex];
   if (entry.lock==lock && entry.depth >= depth) {
      if (entry.flag == EXACT)
         return entry.value;
      else if (entry.flag == LOWERBOUND)
         alpha = max(alpha, entry.value);
      else if (entry.flag == UPPERBOUND)
         beta = min(beta, entry.value);

      if (alpha >= beta)
         return entry.value;
   }
    
   value= -UBOUND;
   for (int i=0; i<WIDTH; i++) { // center outwards produces much faster execution
      int x = "3241506"[i] - '0';
      if (canPlay(x)) {
         makemove(x);
         value = max(value,-negamax(depth-1, -beta, -alpha));
         backmove();
         if (alpha < value) alpha = value;
         if (alpha >= beta) break;
      }
   }
  
   ttCount++;
   entry.value = value;
   entry.lock = lock;
   entry.depth = depth;
   if (value <= alphaOrig)
      entry.flag = UPPERBOUND;
   else if (value >= beta)
      entry.flag = LOWERBOUND;
   else
      entry.flag = EXACT;
   tt[ttindex] = entry;

   return value;
}

void solve(int depth,int alpha,int beta)
{
   nodes = 0;
   ttCount = 0;
   tt_init();
      
   for (int x = 0, n=0; x < WIDTH; x++)
      if (canPlay(x)) {
         makemove(x);
         printf("x=%d,%d\n", x+1, -negamax(depth-1, -beta, -alpha));
         backmove();
      }
}

int main(int argc, char *argv[])  
{
   int c, i, maxdepth;
   char *pos;
  
   if (argc != 3) {
      printf("usage sg pos maxdepth\n");
      return 1;
   }
   pos = argv[1];
   maxdepth = atoi(argv[2]);
   reset();
   for (i=0; pos[i]!=0; i++) {
      c = pos[i];
      if (c >= '1' && c <= '0'+WIDTH)
         makemove(c - '1');
   }
   
   printf("Using %d transposition table entries of size %lu.\n", TRANSIZE, sizeof(ttentry));
   printf("pos: %s\nnplies: %d\nmaxdepth: %d\n",pos,nplies,maxdepth);

   msecs = millisecs();
   solve(maxdepth,-UBOUND,UBOUND);
   msecs = 1L + millisecs() - msecs; // prevent division by 0
  
   printf("Table elements used: %lu\n", ttCount);
   printf("%llu pos / %llu msec = %.1f Kpos/sec\n",
     nodes, msecs, (double)nodes/msecs);

}
