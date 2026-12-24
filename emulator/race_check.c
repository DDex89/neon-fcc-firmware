/* Lost updates between the main program and an interrupt handler, tried exhaustively with the real instructions of an image.
 *
 *   race_check ROM MAIN_START MAIN_END ISR_START ISR_END RAM[,RAM...] < states
 *
 * Every line of the input is one starting state: "addr=value ..." in hex, "A=value" is accumulator A at the start of the handler
 * fragment. For every state the main fragment runs once per instruction boundary with the handler fragment inserted there, if
 * interrupts are allowed at that point. The listed RAM bytes must then hold what one of the two orders "handler first" or "handler
 * last" gives. Output: number of insertions, number of results that neither order explains, first example, longest masked stretch. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "hc11.h"
static u8 m[65536], ram0[4096];
u8 rd8(u16 a) { return m[a]; }
void wr8(u16 a, u8 v) { if (a < 0x1000) m[a] = v; }
static u16 ms, me, is, ie; static int w[16], nw, isr_a;
static void isr(Cpu *c) { Cpu s = *c; Cpu q = *c; q.a = (u8)isr_a; q.cc |= CC_I; q.sp = (u16)(q.sp - 9); q.pc = is; for (int k = 0; k < 2000 && q.pc != ie; k++) cpu_step(&q); if (q.pc != ie) { fprintf(stderr, "handler fragment did not end\n"); exit(2); } *c = s; }
/* k: insert before instruction k; -1 never. Returns the number of instructions, *done = inserted. */
static int run(int k, int *done, int *mask) {
    Cpu c; memset(&c, 0, sizeof c); c.sp = 0x4E0; c.cc = 0xC0; c.pc = ms; memcpy(m, ram0, 4096); *done = 0; int n = 0, cur = 0;
    for (; c.pc != me; n++) { if (n > 2000) { fprintf(stderr, "main fragment did not end\n"); exit(2); }
        if (n == k && !(c.cc & CC_I)) { isr(&c); *done = 1; }
        int cy = cpu_step(&c); if (c.cc & CC_I) { cur += cy; if (cur > *mask) *mask = cur; } else cur = 0; }
    return n; }
static void snap(u8 *o) { for (int k = 0; k < nw; k++) o[k] = m[w[k]]; }
int main(int argc, char **argv) {
    if (argc != 7) return 2;
    FILE *f = fopen(argv[1], "rb"); if (!f || fread(m + 0x1200, 1, 60928, f) != 60928) return 2; fclose(f);
    ms = (u16)strtoul(argv[2], 0, 16); me = (u16)strtoul(argv[3], 0, 16); is = (u16)strtoul(argv[4], 0, 16); ie = (u16)strtoul(argv[5], 0, 16);
    for (char *p = strtok(argv[6], ","); p; p = strtok(0, ",")) w[nw++] = (int)strtoul(p, 0, 16);
    char line[1024], first[1200] = ""; long tried = 0, bad = 0, states = 0; int mask = 0, d, dummy = 0;
    while (fgets(line, sizeof line, stdin)) {
        char copy[1024]; strcpy(copy, line); memset(ram0, 0, sizeof ram0); isr_a = 0; states++;
        for (char *p = strtok(line, " \n"); p; p = strtok(0, " \n")) { char *e = strchr(p, '='); int v = (int)strtoul(e + 1, 0, 16); if (*p == 'A' && p[1] == '=') isr_a = v; else ram0[strtoul(p, 0, 16) & 0xFFF] = (u8)v; }
        u8 before[16], after[16], now[16]; Cpu c; memset(&c, 0, sizeof c); c.sp = 0x4E0; c.cc = 0xC0;
        int n = run(-1, &d, &mask); isr(&c); snap(after);                                                  /* main, then handler */
        u8 keep[4096]; memcpy(m, ram0, 4096); isr(&c); memcpy(keep, ram0, 4096); memcpy(ram0, m, 4096); run(-1, &d, &dummy); snap(before); memcpy(ram0, keep, 4096);
        for (int k = 1; k < n + 8; k++) { run(k, &d, &dummy); if (!d) continue; snap(now); tried++;
            if (memcmp(now, before, (size_t)nw) && memcmp(now, after, (size_t)nw)) { if (!bad++) { int o = sprintf(first, "start %.*s, before instruction %d:", (int)strcspn(copy, "\n"), copy, k + 1);
                for (int j = 0; j < nw; j++) o += sprintf(first + o, " %04X=%02X (%02X or %02X)", w[j], now[j], before[j], after[j]); } } } }
    printf("%ld %ld %ld %d %s\n", states, tried, bad, mask, first); return 0; }
