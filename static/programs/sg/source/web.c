// Stands in for the C library: just enough for sg.c to run in a web page.
#include <stdarg.h>
#include <stdlib.h>
#include <sys/resource.h>
__attribute__((import_module("page"), import_name("put"))) void put(int c);
__attribute__((import_module("page"), import_name("ms"))) double ms(void);
extern unsigned char __heap_base;
void *calloc(size_t n, size_t s) {            // called once; new pages are already zero
  size_t at = ((size_t)&__heap_base + 7) & ~7ul, need = at + n*s, have = __builtin_wasm_memory_size(0) << 16;
  if (need > have && __builtin_wasm_memory_grow(0, (need - have + 65535) >> 16) == (size_t)-1) return 0;
  return (void *)at;
}
void exit(int c) { __builtin_trap(); }
int atoi(const char *s) { int v = 0; while (*s >= '0' && *s <= '9') v = 10*v + *s++ - '0'; return v; }
int getrusage(int who, struct rusage *r) {
  double t = ms(); r->ru_utime.tv_sec = (long)(t/1000); r->ru_utime.tv_usec = (long)((t - 1000.0*r->ru_utime.tv_sec)*1000); return 0;
}
static void num(unsigned long long v) { if (v > 9) num(v/10); put('0' + (int)(v%10)); }
int printf(const char *f, ...) {
  va_list a; va_start(a, f);
  for (; *f; f++) {
    if (*f != '%') { put(*f); continue; }
    if (*++f == 'd') { int v = va_arg(a, int); if (v < 0) { put('-'); v = -v; } num(v); }
    else if (*f == 's') { for (const char *s = va_arg(a, const char *); *s; s++) put(*s); }
    else if (f[0] == '.') { f += 2; unsigned long long t = (unsigned long long)(va_arg(a, double)*10 + .5); num(t/10); put('.'); put('0' + (int)(t%10)); }
    else if (f[1] == 'l') { f += 2; num(va_arg(a, unsigned long long)); }
    else { f++; num(va_arg(a, unsigned long)); }
  }
  va_end(a); return 0;
}
int main(int argc, char *argv[]);
char position[64], depth[8]; static char *args[] = {"sg", position, depth};
__attribute__((export_name("position"))) char *getPosition(void) { return position; }
__attribute__((export_name("depth"))) char *getDepth(void) { return depth; }
__attribute__((export_name("run"))) int run(void) { return main(3, args); }
