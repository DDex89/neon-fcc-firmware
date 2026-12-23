/* Prints random single-instruction test vectors of the C core (hc11.h) for the comparison with the JavaScript core in
 * research/tools: every documented opcode, N random register and memory states each.
 * usage: core_vectors N > vectors.txt ; node emulator/core_compare.mjs vectors.txt */
#include <stdio.h>
#include <stdlib.h>
#include "hc11.h"
static u8 m[65536];
u8 rd8(u16 a) { return m[a]; }
void wr8(u16 a, u8 v) { m[a] = v; }
static uint32_t s = 12345;
static unsigned rnd(void) { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return s; }
int main(int argc, char **argv) {
    int n = argc > 1 ? atoi(argv[1]) : 50, pages[4] = {0, 0x18, 0x1A, 0xCD};
    for (int p = 0; p < 4; p++) for (int op = 0; op < 256; op++) {
        if (!p && (op == 0x18 || op == 0x1A || op == 0xCD || op == 0x00 || op == 0x3E || op == 0xCF || op == 0x3F)) continue;
        for (int k = 0; k < n; k++) {
            Cpu c; memset(&c, 0, sizeof c); uint32_t seed = rnd(); uint32_t q = seed;
            for (int a = 0x20; a < 0x400; a++) { q = q * 1103515245u + 12345u; m[a] = (u8)(q >> 16); }
            u16 pc = 0x2000; int i = 0; if (p) m[pc + i++] = (u8)pages[p]; m[pc + i++] = (u8)op;
            /* operand bytes: keep every address inside $0040-$03F0 */
            int hi = op >> 4, ext = hi == 7 || hi == 11 || hi == 15; for (int j = 0; j < 4; j++) m[pc + i + j] = (u8)(0x40 + rnd() % 0xB0);
            if (ext) { m[pc + i] = (u8)(rnd() % 3 + 1); }
            c.a = (u8)rnd(); c.b = (u8)rnd(); c.x = (u16)(0x100 + rnd() % 0x200); c.y = (u16)(0x100 + rnd() % 0x200); c.sp = (u16)(0x300 + rnd() % 0x80); c.cc = (u8)(0x90 | (rnd() & 0x2F)); c.pc = pc;
            if (!p && (op == 2 || op == 3) && rnd() % 2) c.x = (u16)rnd();
            Cpu i0 = c; u8 b[5]; memcpy(b, m + pc, 5);
            int cy = cpu_step(&c); if (c.illegal) break;
            uint32_t h = 2166136261u; for (int a = 0x20; a < 0x400; a++) { h ^= m[a]; h *= 16777619u; }
            printf("%u %02x%02x%02x%02x%02x %d %d %d %d %d %d  %d %d %d %d %d %d %d %d %u\n", seed, b[0], b[1], b[2], b[3], b[4], i0.a, i0.b, i0.x, i0.y, i0.sp, i0.cc, c.a, c.b, c.x, c.y, c.sp, c.pc, c.cc, cy, h); } }
    return 0; }
