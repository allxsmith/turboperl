#!/bin/sh
# Makes ../sg.wasm from sg.c, game.c and web.c. Needs clang with its WebAssembly linker, and nothing else.
cd "$(dirname "$0")" && t=$(mktemp -d) && mkdir -p "$t/sys" || exit 1
echo 'int printf(const char *f, ...);' > "$t/stdio.h"
echo 'typedef unsigned long size_t; void *calloc(size_t n, size_t s); void exit(int c); int atoi(const char *s);' > "$t/stdlib.h"
echo > "$t/sys/time.h"
printf '#define RUSAGE_SELF 0\nstruct rusage { struct { long tv_sec, tv_usec; } ru_utime; };\nint getrusage(int who, struct rusage *r);\n' > "$t/sys/resource.h"
sed 's/^#define TRANSIZE .*/#define TRANSIZE 8388593/' sg.c > "$t/sg.c"
clang --target=wasm32 -O3 -ffreestanding -fno-builtin -nostdlib -w -I"$t" -I. -Wl,--no-entry -Wl,-z,stack-size=65536 -o ../sg.wasm "$t/sg.c" web.c
