/* The new code of enhanced/wide16-option in the 68HC11 core of the simulator, against a model in C and against the image below it.
 *
 *   wide16_check OLD NEW READ ON OFF ON_CUT OFF_CUT [READER...]
 *
 * OLD: image without the option, NEW: with it. Addresses in hex. The image says itself which pin it is made for; the readers only for pin 7.
 *   own       the reading with the calibration of the image: every A/D value, every pressure, times around the limit
 *   random    the same with random calibrations, times and lengths of the pass
 *   off       switched off: the A/D value goes through, nothing else is left
 *   cut       in front of the overboost test, fuel on and fuel cut: every time; decides by the highest bit alone and keeps the registers
 *   readers   pin 7, every place that reads the sensor: same registers and way as OLD when the value is the same
 * After each piece the stack pointer must be as before and nothing but the results may be written.
 * Output per group: name, inputs, differences, mean cycles old and new, first difference. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../../emulator/hc11.h"
static u8 mem[2][65536], *m; static int wrote;
u8 rd8(u16 a) { return m[a]; }
void wr8(u16 a, u8 v) { m[a] = v; if ((a < 0x480 || a > 0x4E2) && !(a >= 0x2F8 && a <= 0x2FE) && !(mem[1][0xDF7B] == 8 ? a == 0x8C || a == 0x8D || a == 0x65 || a == 0xB6 || a == 0xB8 || a == 0x43B : a == 0x174 || a == 0x175)) wrote = a + 1; }
static unsigned long long seed = 88172645463325252ull;
static unsigned rnd(void) { seed ^= seed << 13; seed ^= seed >> 7; seed ^= seed << 17; return (unsigned)(seed >> 11); }
static long n, bad; static double cyc[2]; static long cnt[2]; static char first[300]; static int depth;
#define SP0 0x4E0
#define STOP 0xFFF0
static Cpu run(int k, u16 pc, u16 e1, u16 e2, int d, int x, int y, int steps) {
    Cpu c; memset(&c, 0, sizeof c); m = mem[k]; c.a = (u8)(d >> 8); c.b = (u8)d; c.x = (u16)x; c.y = (u16)y; c.cc = 0xD0; c.pc = pc; c.sp = SP0; m[SP0 + 1] = STOP >> 8; m[SP0 + 2] = STOP & 255; wrote = 0; int t = 0;
    for (int i = 0; c.pc != e1 && c.pc != e2 && i != steps; i++) { t += cpu_step(&c); if (SP0 - c.sp > depth) depth = SP0 - c.sp; if (i > 300 || c.illegal) { fprintf(stderr, "piece at $%04X does not end, now $%04X\n", pc, c.pc); exit(2); } }
    if (c.sp != SP0 + 2 * (c.pc == STOP)) wrote = -1;
    cyc[k] += t; cnt[k]++; return c; }
static void test(int ok, const char *f, long a, long b, long c, long got, long want) { n++; if ((!ok || wrote) && !bad++) sprintf(first, "%s (%ld, %ld, %ld): %ld instead of %ld, stray write or register %d", f, a, b, c, got, want, wrote); }
static void report(const char *name) { printf("%s|%ld|%ld|%.0f|%.0f|%s\n", name, n, bad, cnt[0] ? cyc[0] / cnt[0] : 0, cnt[1] ? cyc[1] / cnt[1] : 0, first); n = bad = 0; cyc[0] = cyc[1] = cnt[0] = cnt[1] = 0; *first = 0; }
static u8 *B = mem[1] + 0xDF70;                    /* switch 7, lowest 8, highest 9, no signal 10, pin 11, offset 12, slope 14, target 16, limit 18, pressure 20, time 22 */
static void w16(u16 a, int v) { mem[1][a] = (u8)(v >> 8); mem[1][a + 1] = (u8)v; }
static int r16(u16 a) { return mem[1][a] << 8 | mem[1][a + 1]; }
static int cal(int o) { return B[o] << 8 | B[o + 1]; }
static u16 rd;
static int volts(int lam, int closed) {             /* a narrowband sensor at this lambda, 5/255 V */
    int d = cal(16) - lam; if (d < 4 * 32) d = 4 * 32; if (d > 42 * 32) d = 42 * 32; d >>= 5; return B[11] == 8 && !closed ? d >= 25 ? 42 : 4 : d; }
static void reading(int raw, int p, int t, int pass, int cuts, const char *what) {
    int pin8 = B[11] == 8, d = (int)(rnd() & 65535), flags = (int)(rnd() & 255), load = (int)(rnd() & 255), timer = 1 + (int)(rnd() % 255); if (pin8) d = (d & 0xFF00) | raw;
    w16(0x16E, pin8 ? d : raw); w16(0x464, p); w16(0x2FC, t); mem[1][0x455] = (u8)pass; mem[1][0x2FE] = (u8)cuts; w16(0x2F8, (int)(rnd() & 65535)); mem[1][0x2FA] = (u8)rnd(); mem[1][0x2FB] = (u8)~raw;
    mem[1][0x8D] = (u8)~raw; mem[1][0x65] = (u8)flags; mem[1][0xEE] = (u8)load; mem[1][0xB6] = mem[1][0xB8] = mem[1][0x43B] = (u8)timer;
    Cpu c = run(1, rd, STOP, STOP, d, 0x1000, 0x400, -1);
    int on = B[7] != 0, signal = raw >= B[8] && raw <= B[9], none = on && !signal, lam = on && signal ? (cal(12) + ((cal(14) * raw + 128) >> 8)) & 65535 : 0, closed = flags >> 4 & 1, out = none && pin8 && closed;
    int o2 = !on ? raw : !signal ? (pin8 && load & 1 ? 100 : 23) : volts(lam, closed), lean = on && (signal ? lam > cal(18) : B[10]), want, wc = cuts;
    if (!on || p <= cal(20)) want = 0; else if (t & 0x8000) want = t; else if (!lean) want = 0; else { want = t + pass; if (want >= cal(22)) want = 65535, wc = (cuts + 1) & 255; }
    int ok = r16(0x2F8) == lam && mem[1][0x2FB] == raw && r16(0x2FC) == want && mem[1][0x2FE] == wc && !(c.cc & 0x10);
    if (pin8) ok = ok && mem[1][0x8D] == o2 && mem[1][0x8C] == d >> 8 && mem[1][0x65] == (out ? flags & ~16 : flags) && mem[1][0x43B] == (out ? 8 : timer) && mem[1][0xB6] == (out ? 0 : timer) && mem[1][0xB8] == (out ? 0 : timer);
    else ok = ok && mem[1][0x2FA] == o2 && r16(0x174) == d && r16(0x16E) == raw && mem[1][0x65] == flags;
    test(ok, what, raw, p, t, mem[1][pin8 ? 0x8D : 0x2FA], o2); }
int main(int argc, char **argv) {
    if (argc < 8) return 2;
    for (int k = 0; k < 2; k++) { FILE *f = fopen(argv[1 + k], "rb"); if (!f || fread(mem[k] + 0x1200, 1, 60928, f) != 60928) return 2; fclose(f); }
    u16 h[64]; for (int k = 3; k < argc; k++) h[k] = (u16)strtoul(argv[k], 0, 16);
    u16 on = h[4], off = h[5]; u8 b0[24]; memcpy(b0, B, 24); rd = h[3];
    if (memcmp(B, "WIDE16\2", 7) || (B[11] != 7 && B[11] != 8) || (argc > 8) != (B[11] == 7) || mem[0][on] != 0x7E || mem[0][off] != 0x7E) return 3;
    u16 next[2] = {(u16)(mem[0][on + 1] << 8 | mem[0][on + 2]), (u16)(mem[0][off + 1] << 8 | mem[0][off + 2])};
    for (int raw = 0; raw < 256; raw++) for (int p = 0; p < 1024; p++) { int l = cal(22); const int T[4] = {0, l - 1 - (int)(rnd() % 60), 65535, (int)(rnd() % (unsigned)l)}; for (int k = 0; k < 4; k++) reading(raw, p, T[k], 21 + (int)(rnd() % 60), (int)(rnd() & 255), "own calibration: A/D value, pressure, time"); }
    report("own");
    for (long j = 0; j < 1500000; j++) {
        if (j % 50 == 0) { w16(0xDF7C, (int)(rnd() % 30000)); w16(0xDF7E, (int)(rnd() % (j % 100 ? 35000 : 65536))); w16(0xDF80, 29500 + (int)(rnd() % 7000)); w16(0xDF82, 16384 + (int)(rnd() % 30000)); w16(0xDF84, 200 + (int)(rnd() % 400)); w16(0xDF86, 1 + (int)(rnd() % 32000)); B[8] = (u8)(rnd() % 60); B[9] = (u8)(j % 150 ? 255 : 100 + rnd() % 156); B[10] = rnd() & 1; }
        int l = cal(22), t = j % 3 == 0 ? l - (int)(rnd() % 256) : (int)(rnd() & 65535); if (t < 0) t = 0;
        reading((int)(rnd() & 255), j % 4 ? cal(20) - 3 + (int)(rnd() % 200) : (int)(rnd() % 1024), t, (int)(rnd() & 255), (int)(rnd() & 255), "random calibration: A/D value, pressure, time"); }
    memcpy(B, b0, 24); report("random");
    B[7] = 0; for (int raw = 0; raw < 256; raw++) for (int k = 0; k < 1000; k++) reading(raw, (int)(rnd() % 1024), (int)(rnd() & 65535), (int)(rnd() & 255), (int)(rnd() & 255), "switched off: A/D value, pressure, time");
    B[7] = b0[7]; report("off");
    for (int side = 0; side < 2; side++) for (int t = 0; t < 65536; t++) { int d = (int)(rnd() & 65535), x = (int)(rnd() & 65535), y = (int)(rnd() & 65535); w16(0x2FC, t); u16 stop = h[6 + side]; Cpu c = run(1, side ? off : on, stop, next[side], d, x, y, -1);
        test(c.pc == (t & 0x8000 ? stop : next[side]) && (c.a << 8 | c.b) == d && c.x == x && c.y == y && (c.cc & 0x10), "time, side", t, side, 0, c.pc, t & 0x8000 ? stop : next[side]); }
    report("cut");
    for (int k = 8; k < argc; k++) for (int v = 0; v < 256; v++) { int d = (int)(rnd() & 65535); mem[0][0x16F] = (u8)v; mem[1][0x2FA] = (u8)v; mem[1][0x16F] = (u8)~v; Cpu o = run(0, h[k], 0, 0, d, 1, 2, 1), c = run(1, h[k], 0, 0, d, 1, 2, 1);
        test(o.a == c.a && o.b == c.b && o.x == c.x && o.y == c.y && o.cc == c.cc && o.pc == c.pc && (c.a == v || c.b == v), "place, value", h[k], v, 0, c.a << 8 | c.b, o.a << 8 | o.b); }
    if (argc > 8) report("readers");
    printf("stack|%d\n", depth);
    return 0; }
