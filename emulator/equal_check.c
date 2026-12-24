/* Same results in less time? Runs a routine or a piece of a routine of two images on the same inputs and compares what counts.
 *
 *   equal_check OLD NEW curve  ENTRY [table ...]                   curves (count, x, y, slope): every x of every table, and random tables
 *   equal_check OLD NEW map    ENTRY axis|even [table ...]         maps: every pair of coordinates of every table, and random maps
 *   equal_check OLD NEW scale  ENTRY                               D = Y x D / 256: all 16.7 million products with A = 1, random others
 *   equal_check OLD NEW piece  START END[,END2] COUNT RAM[,RAM...] CAL[,CAL...] [addr:mask ...] [+AB]   a piece of code with random RAM and calibration
 *
 * Addresses in hex. curve compares A, B, N, Z, map and scale A and B, all three the stack pointer and that nothing but the stack is written.
 * piece: ends at END, at END2 or with a return. RAM = bytes that may differ afterwards (scratch), CAL = calibration bytes to fill with random values, addr:mask = restrict a RAM byte, +A +B +AB = these registers must agree at the end.
 * Output: inputs, differences, mean cycles old and new, longest old and new, first difference. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "hc11.h"
static u8 mem[2][65536], *m; static int who;
u8 rd8(u16 a) { return m[a]; }
static int only_stack;
void wr8(u16 a, u8 v) { if (a < 0x1000 && !(only_stack && (a < 0x480 || a > 0x4E0))) m[a] = v; else { fprintf(stderr, "write to $%04X\n", a); exit(2); } }
static unsigned long long seed = 88172645463325252ull;
static unsigned rnd(void) { seed ^= seed << 13; seed ^= seed >> 7; seed ^= seed << 17; return (unsigned)(seed >> 11); }
static long n, bad; static double cyc[2]; static int top[2]; static char first[400];
#define SP0 0x4E0
static u16 end2;
static Cpu call(int k, u16 pc, u16 end, u8 a, u8 b, u16 x, u16 y) {
    Cpu c; memset(&c, 0, sizeof c); who = k; m = mem[k]; c.a = a; c.b = b; c.x = x; c.y = y; c.cc = 0xD0; c.sp = SP0; c.pc = pc;
    if (!end) end = 0x0FEE;
    m[SP0 - 1] = (u8)(end >> 8); m[SP0] = (u8)end; c.sp = SP0 - 2;
    int t = 0, i = 0; for (; c.pc != end && (!end2 || c.pc != end2); i++) { t += cpu_step(&c); if (i > 100000 || c.illegal) { fprintf(stderr, "image %d: piece at $%04X does not end\n", k, pc); exit(2); } }
    c.wait = c.pc; cyc[k] += t; if (t > top[k]) top[k] = t; return c; }
static void report(void) { printf("%ld %ld %.1f %.1f %d %d %s\n", n, bad, cyc[0] / n, cyc[1] / n, top[0], top[1], first); exit(0); }
static void one(u16 e, u8 a, u8 b, u16 x, u16 y, int flags) {
    Cpu p = call(0, e, 0, a, b, x, y), q = call(1, e, 0, a, b, x, y); n++;
    if (p.a != q.a || p.b != q.b || p.sp != q.sp || (flags && ((p.cc ^ q.cc) & 0x0C)))
        if (!bad++) sprintf(first, "A=%02X B=%02X X=%04X Y=%04X: %02X%02X/%02X instead of %02X%02X/%02X", a, b, x, y, q.a, q.b, q.cc, p.a, p.b, p.cc); }
static void put(u16 a, u8 v) { mem[0][a] = mem[1][a] = v; }
int main(int argc, char **argv) {
    if (argc < 5) return 2;
    for (int k = 0; k < 2; k++) { FILE *f = fopen(argv[1 + k], "rb"); if (!f || fread(mem[k] + 0x1200, 1, 60928, f) != 60928) { fprintf(stderr, "cannot read %s\n", argv[1 + k]); return 2; } fclose(f); }
    u16 e = (u16)strtoul(argv[4], 0, 16);
    only_stack = strcmp(argv[3], "piece") != 0;
    if (!strcmp(argv[3], "curve")) {
        for (int k = 5; k < argc; k++) for (int a = 0; a < 256; a++) one(e, (u8)a, (u8)rnd(), (u16)strtoul(argv[k], 0, 16), 0, 1);
        for (int t = 0; t < 40000; t++) { int c = 1 + rnd() % 14, x = rnd() % 60, mono = rnd() % 4; u16 w = 0x600; put(w++, (u8)c);
            for (int j = 0; j < c; j++) { put(w++, mono ? (u8)x : (u8)rnd()); x += 1 + rnd() % 30; if (x > 255) x = 255; put(w++, (u8)rnd()); int s = rnd() % 5; put(w++, s < 2 ? 0 : s == 2 ? 255 : (u8)rnd()); put(w++, (u8)rnd()); }
            for (int a = 0; a < 256; a++) one(e, (u8)a, (u8)rnd(), 0x600, (u16)rnd(), 1); }
        report(); }
    if (!strcmp(argv[3], "map")) {
        int axis = !strcmp(argv[5], "axis");
        for (int k = 6; k < argc; k++) for (int a = 0; a < 65536; a++) one(e, (u8)(a >> 8), (u8)a, (u16)strtoul(argv[k], 0, 16), 0, 0);
        for (int t = 0; t < 3000; t++) { int r = 1 + rnd() % 18, c = 1 + rnd() % 18, x = rnd() % 40, soft = rnd() % 3, v = rnd() % 256; u16 w = 0x600; static const u8 sg[6] = {0, 0, 0x80, 0xFF, 0x80, 1};
            put(w++, (u8)r); put(w++, (u8)c); put(w++, sg[rnd() % 6]); if (axis) for (int j = 0; j < c; j++) { put(w++, (u8)x); x += 1 + rnd() % 30; if (x > 255) x = 255; }
            for (int j = 0; j < r * c + c + 2; j++) { if (soft) v += (int)(rnd() % 13) - 6; put(w++, soft ? (u8)v : (u8)rnd()); }
            for (int j = 0; j < 4000; j++) one(e, rnd() % 9 ? (u8)rnd() : 0, rnd() % 9 ? (u8)rnd() : 255, 0x600, 0, 0); }
        report(); }
    if (!strcmp(argv[3], "scale")) {
        for (int y = 0; y < 65536; y++) for (int b = 0; b < 256; b++) one(e, 1, (u8)b, 0, (u16)y, 0);
        for (long j = 0; j < 20000000; j++) { unsigned r = rnd(); one(e, (u8)(r % 3 ? rnd() % 6 : rnd()), (u8)rnd(), 0, (u16)(r % 5 ? rnd() : rnd() % 2000), 0); }
        report(); }
    if (!strcmp(argv[3], "piece") && argc >= 9) {
        u16 end = (u16)strtoul(argv[5], 0, 16); long count = atol(argv[6]); { char *q = strchr(argv[5], ','); if (q) end2 = (u16)strtoul(q + 1, 0, 16); } static u8 skip[4096]; int cal[32], nc = 0, ra = 0, rb = 0; char *p;
        for (int k = 9; k < argc; k++) if (*argv[k] == '+') ra |= strchr(argv[k], 'A') != 0, rb |= strchr(argv[k], 'B') != 0;
        for (p = strtok(argv[7], ","); p; p = strtok(0, ",")) skip[strtoul(p, 0, 16)] = 1;
        for (p = strtok(argv[8], ","); p; p = strtok(0, ",")) if (*p != '-') cal[nc++] = (int)strtoul(p, 0, 16);
        for (long j = 0; j < count; j++) {
            for (int a = 0; a < 0x4A0; a += 4) { unsigned r = rnd(); if (a < 0x100 || (a >= 0x180 && a < 0x1B0) || a >= 0x440) for (int q = 0; q < 4; q++) put((u16)(a + q), (u8)(r >> (8 * q))); }
            if (j & 1) { u8 v = (u8)rnd(); static const u16 near_[][3] = {{0x8F, 0x86, 0}, {0x8F, 0x191, 0}, {0x8F, 0x193, 0}, {0x8B, 0x83, 0}}; int q = rnd() % 4; put(near_[q][0], v); put(near_[q][1], (u8)(v + rnd() % 5 - 2)); }
            for (int q = 0; q < nc; q++) put((u16)cal[q], rnd() % 6 ? (u8)rnd() : 0);
            for (int k = 9; k < argc; k++) if (*argv[k] != '+') { char *c = strchr(argv[k], ':'); u16 a = (u16)strtoul(argv[k], 0, 16); put(a, mem[0][a] & (u8)strtoul(c + 1, 0, 16)); }
            static u8 before[4096]; memcpy(before, mem[0], 4096); n++;
            Cpu c0 = call(0, e, end, 0, 0, 0, 0), c1 = call(1, e, end, 0, 0, 0, 0); int d = c0.sp != c1.sp || c0.wait != c1.wait ? 0x4E0 : -1;
            if (d < 0 && ((ra && c0.a != c1.a) || (rb && c0.b != c1.b))) d = 0x4E1;
            for (int a = 0; a < 0x4A0 && d < 0; a++) if (!skip[a] && mem[0][a] != mem[1][a]) d = a;
            if (d >= 0 && !bad++) sprintf(first, "input %ld: $%04X = %02X instead of %02X (before %02X)", j, d, mem[1][d], mem[0][d], before[d]); }
        report(); }
    return 2; }
