/* Motorola 68HC11 CPU core: all documented instructions, documented cycle counts.
 * Written for this project from the M68HC11 reference manual. The host supplies rd8/wr8.
 * SPDX-License-Identifier: MIT */
#ifndef HC11_H
#define HC11_H
#include <stdint.h>
#include <string.h>

typedef uint8_t u8; typedef uint16_t u16; typedef uint64_t u64;
enum { CC_C = 1, CC_V = 2, CC_Z = 4, CC_N = 8, CC_I = 16, CC_H = 32, CC_X = 64, CC_S = 128 };

typedef struct { u8 a, b, cc; u16 x, y, sp, pc; int illegal, wait; u16 op_pc; } Cpu;

u8 rd8(u16 a);
void wr8(u16 a, u8 v);
static inline u16 rd16(u16 a) { u8 h = rd8(a); return (u16)(h << 8 | rd8((u16)(a + 1))); }
static inline void wr16(u16 a, u16 v) { wr8(a, v >> 8); wr8((u16)(a + 1), v & 255); }

#define D(c) ((u16)((c)->a << 8 | (c)->b))
static inline void setd(Cpu *c, u16 v) { c->a = v >> 8; c->b = v & 255; }
static inline void push8(Cpu *c, u8 v) { wr8(c->sp, v); c->sp--; }
static inline u8 pull8(Cpu *c) { c->sp++; return rd8(c->sp); }
static inline void push16(Cpu *c, u16 v) { push8(c, v & 255); push8(c, v >> 8); }
static inline u16 pull16(Cpu *c) { u8 h = pull8(c); return (u16)(h << 8 | pull8(c)); }
#define F(c, m, on) ((c)->cc = (on) ? ((c)->cc | (m)) : ((c)->cc & (u8)~(m)))

static inline void nz8(Cpu *c, u8 v) { F(c, CC_N, v & 128); F(c, CC_Z, v == 0); }
static inline void nz16(Cpu *c, u16 v) { F(c, CC_N, v & 0x8000); F(c, CC_Z, v == 0); }
static inline u8 log8(Cpu *c, u8 v) { nz8(c, v); F(c, CC_V, 0); return v; }
static inline u16 log16(Cpu *c, u16 v) { nz16(c, v); F(c, CC_V, 0); return v; }
static inline u8 add8(Cpu *c, u8 a, u8 b, int k) {
    unsigned r = a + b + k; nz8(c, (u8)r); F(c, CC_C, r > 255);
    F(c, CC_V, (~(a ^ b) & (a ^ r)) & 128); F(c, CC_H, ((a & 15) + (b & 15) + k) > 15); return (u8)r; }
static inline u8 sub8(Cpu *c, u8 a, u8 b, int k) {
    unsigned r = (unsigned)a - b - k; nz8(c, (u8)r); F(c, CC_C, (unsigned)a < (unsigned)b + k);
    F(c, CC_V, ((a ^ b) & (a ^ r)) & 128); return (u8)r; }
static inline u16 add16(Cpu *c, u16 a, u16 b) {
    uint32_t r = (uint32_t)a + b; nz16(c, (u16)r); F(c, CC_C, r > 65535); F(c, CC_V, (~(a ^ b) & (a ^ r)) & 0x8000); return (u16)r; }
static inline u16 sub16(Cpu *c, u16 a, u16 b) {
    uint32_t r = (uint32_t)a - b; nz16(c, (u16)r); F(c, CC_C, a < b); F(c, CC_V, ((a ^ b) & (a ^ r)) & 0x8000); return (u16)r; }
/* read-modify-write group, low nibble of opcodes $4x-$7x */
static inline u8 rmw(Cpu *c, int n, u8 v) {
    u8 r; int k = c->cc & CC_C;
    switch (n) {
    case 0x0: r = (u8)-v; nz8(c, r); F(c, CC_V, r == 128); F(c, CC_C, r != 0); return r;             /* NEG */
    case 0x3: r = (u8)~v; nz8(c, r); F(c, CC_V, 0); F(c, CC_C, 1); return r;                         /* COM */
    case 0x4: r = v >> 1; nz8(c, r); F(c, CC_C, v & 1); break;                                       /* LSR */
    case 0x6: r = (u8)(v >> 1 | k << 7); nz8(c, r); F(c, CC_C, v & 1); break;                        /* ROR */
    case 0x7: r = (u8)(v >> 1 | (v & 128)); nz8(c, r); F(c, CC_C, v & 1); break;                     /* ASR */
    case 0x8: r = (u8)(v << 1); nz8(c, r); F(c, CC_C, v & 128); break;                               /* ASL */
    case 0x9: r = (u8)(v << 1 | k); nz8(c, r); F(c, CC_C, v & 128); break;                           /* ROL */
    case 0xA: r = (u8)(v - 1); nz8(c, r); F(c, CC_V, v == 128); return r;                            /* DEC */
    case 0xC: r = (u8)(v + 1); nz8(c, r); F(c, CC_V, v == 127); return r;                            /* INC */
    case 0xD: nz8(c, v); F(c, CC_V, 0); F(c, CC_C, 0); return v;                                     /* TST */
    default:  c->cc = (u8)((c->cc & ~(CC_N | CC_V | CC_C)) | CC_Z); return 0;                        /* CLR */
    }
    F(c, CC_V, !!(c->cc & CC_N) != !!(c->cc & CC_C)); return r; }
static inline int cond(Cpu *c, int n) {
    int C = !!(c->cc & CC_C), V = !!(c->cc & CC_V), Z = !!(c->cc & CC_Z), N = !!(c->cc & CC_N), r;
    switch (n >> 1) { case 0: r = 1; break; case 1: r = !(C | Z); break; case 2: r = !C; break; case 3: r = !Z; break;
        case 4: r = !V; break; case 5: r = !N; break; case 6: r = !(N ^ V); break; default: r = !(Z | (N ^ V)); }
    return (n & 1) ? !r : r; }
static inline void cpu_push_all(Cpu *c) { push16(c, c->pc); push16(c, c->y); push16(c, c->x); push8(c, c->a); push8(c, c->b); push8(c, c->cc); }

/* one instruction; returns the number of E cycles */
static int cpu_step(Cpu *c) {
    c->op_pc = c->pc;
    u8 op = rd8(c->pc++); int pg = 0, cy; u16 ea = 0, w; u8 m;
    if (op == 0x18 || op == 0x1A || op == 0xCD) { pg = op; op = rd8(c->pc++); }
    /* index register for ,X ,Y operands and for the 16-bit X/Y instructions */
    u16 idx = (pg == 0x18 || pg == 0xCD) ? c->y : c->x;
    int yreg = (pg == 0x18 || pg == 0x1A);          /* LDX/STX/CPX become LDY/STY/CPY */
    if (pg == 0x1A || pg == 0xCD) {
        int ok = pg == 0x1A ? (op == 0x83 || op == 0x93 || op == 0xA3 || op == 0xB3 || op == 0xAC || op == 0xEE || op == 0xEF)
                            : (op == 0xA3 || op == 0xAC || op == 0xEE || op == 0xEF);
        if (!ok) { c->illegal = 1; return 4; }
        if ((op & 0xCF) == 0x83) {                   /* CPD */
            switch (op) { case 0x83: w = rd16(c->pc); c->pc += 2; cy = 5; break; case 0x93: w = rd16(rd8(c->pc++)); cy = 6; break;
                case 0xA3: w = rd16((u16)(idx + rd8(c->pc++))); cy = 7; break; default: w = rd16(rd16(c->pc)); c->pc += 2; cy = 7; }
            sub16(c, D(c), w); return cy; }
        ea = (u16)(idx + rd8(c->pc++));
        u16 *r = yreg ? &c->y : &c->x;
        if (op == 0xAC) { sub16(c, *r, rd16(ea)); return 7; }
        if (op == 0xEE) { *r = log16(c, rd16(ea)); return 6; }
        log16(c, *r); wr16(ea, *r); return 6; }
    int px = pg ? 1 : 0;                              /* the $18 prefix costs one cycle */
    if (pg) {                                         /* only Y forms exist behind $18 */
        int h = op >> 4, ok = op == 8 || op == 9 || (op >= 0x1C && op <= 0x1F) || op == 0x30 || op == 0x35 || op == 0x38 || op == 0x3A ||
            op == 0x3C || h == 6 || h == 0xA || h == 0xE || op == 0x8C || op == 0x8F || op == 0x9C || op == 0xBC || op == 0xCE ||
            op == 0xDE || op == 0xDF || op == 0xFE || op == 0xFF;
        if (!ok) { c->illegal = 1; return 4; } }
    switch (op) {
    case 0x01: return 2;
    case 0x02: { u16 n = D(c), d = c->x; if (d) { c->x = n / d; setd(c, n % d); F(c, CC_C, 0); } else { c->x = 0xFFFF; F(c, CC_C, 1); }
                 F(c, CC_V, 0); F(c, CC_Z, c->x == 0); return 41; }
    case 0x03: { u16 n = D(c), d = c->x; F(c, CC_V, d <= n); F(c, CC_C, d == 0);
                 if (d > n) { uint32_t q = (uint32_t)n << 16; c->x = (u16)(q / d); setd(c, (u16)(q % d)); } else c->x = 0xFFFF;
                 F(c, CC_Z, c->x == 0); return 41; }
    case 0x04: w = D(c); F(c, CC_C, w & 1); w >>= 1; setd(c, w); nz16(c, w); F(c, CC_V, c->cc & CC_C); return 3;
    case 0x05: w = D(c); F(c, CC_C, w & 0x8000); w = (u16)(w << 1); setd(c, w); nz16(c, w); F(c, CC_V, !!(c->cc & CC_N) != !!(c->cc & CC_C)); return 3;
    case 0x06: c->cc = (u8)((c->a & ~CC_X) | (c->cc & c->a & CC_X)); return 2;
    case 0x07: c->a = c->cc; return 2;
    case 0x08: if (pg) { c->y++; F(c, CC_Z, !c->y); } else { c->x++; F(c, CC_Z, !c->x); } return 3 + px;
    case 0x09: if (pg) { c->y--; F(c, CC_Z, !c->y); } else { c->x--; F(c, CC_Z, !c->x); } return 3 + px;
    case 0x0A: F(c, CC_V, 0); return 2; case 0x0B: F(c, CC_V, 1); return 2;
    case 0x0C: F(c, CC_C, 0); return 2; case 0x0D: F(c, CC_C, 1); return 2;
    case 0x0E: F(c, CC_I, 0); return 2; case 0x0F: F(c, CC_I, 1); return 2;
    case 0x10: c->a = sub8(c, c->a, c->b, 0); return 2;
    case 0x11: sub8(c, c->a, c->b, 0); return 2;
    case 0x12: case 0x13: case 0x14: case 0x15: ea = rd8(c->pc++); cy = 6; goto bits;
    case 0x1C: case 0x1D: case 0x1E: case 0x1F: ea = (u16)(idx + rd8(c->pc++)); cy = 7 + px;
    bits: { u8 mask = rd8(c->pc++); int k = op & 15; k = k >= 12 ? (k < 14 ? k - 12 : k - 12) : (k < 4 ? k : k - 4);
            /* k: 0 BSET 1 BCLR 2 BRSET 3 BRCLR */
            m = rd8(ea);
            if (k < 2) { m = k ? (u8)(m & ~mask) : (u8)(m | mask); log8(c, m); wr8(ea, m); }
            else { int8_t r = (int8_t)rd8(c->pc++); if (k == 2 ? !((u8)~m & mask) : !(m & mask)) c->pc = (u16)(c->pc + r); }
            return cy; }
    case 0x16: c->b = log8(c, c->a); return 2;
    case 0x17: c->a = log8(c, c->b); return 2;
    case 0x19: { unsigned v = c->a, add = 0; int k = c->cc & CC_C;
                 if ((v & 15) > 9 || (c->cc & CC_H)) add |= 6;
                 if (v > 0x99 || k) { add |= 0x60; k = 1; }
                 v += add; c->a = (u8)v; nz8(c, c->a); F(c, CC_C, k); return 2; }
    case 0x1B: c->a = add8(c, c->a, c->b, 0); return 2;
    case 0x20: case 0x21: case 0x22: case 0x23: case 0x24: case 0x25: case 0x26: case 0x27:
    case 0x28: case 0x29: case 0x2A: case 0x2B: case 0x2C: case 0x2D: case 0x2E: case 0x2F:
        { int8_t r = (int8_t)rd8(c->pc++); if (cond(c, op & 15)) c->pc = (u16)(c->pc + r); return 3; }
    case 0x30: if (pg) c->y = (u16)(c->sp + 1); else c->x = (u16)(c->sp + 1); return 3 + px;
    case 0x31: c->sp++; return 3;
    case 0x32: c->a = pull8(c); return 4; case 0x33: c->b = pull8(c); return 4;
    case 0x34: c->sp--; return 3;
    case 0x35: c->sp = (u16)((pg ? c->y : c->x) - 1); return 3 + px;
    case 0x36: push8(c, c->a); return 3; case 0x37: push8(c, c->b); return 3;
    case 0x38: if (pg) c->y = pull16(c); else c->x = pull16(c); return 5 + px;
    case 0x39: c->pc = pull16(c); return 5;
    case 0x3A: if (pg) c->y = (u16)(c->y + c->b); else c->x = (u16)(c->x + c->b); return 3 + px;
    case 0x3B: m = pull8(c); c->cc = (u8)((m & ~CC_X) | (m & c->cc & CC_X)); c->b = pull8(c); c->a = pull8(c); c->x = pull16(c); c->y = pull16(c); c->pc = pull16(c); return 12;
    case 0x3C: push16(c, pg ? c->y : c->x); return 4 + px;
    case 0x3D: w = (u16)(c->a * c->b); setd(c, w); F(c, CC_C, w & 128); return 10;
    case 0x3E: cpu_push_all(c); c->wait = 1; return 14;
    case 0x3F: cpu_push_all(c); F(c, CC_I, 1); c->pc = rd16(0xFFF6); return 14;
    case 0x8D: { int8_t r = (int8_t)rd8(c->pc++); push16(c, c->pc); c->pc = (u16)(c->pc + r); return 6; }
    case 0x8F: w = D(c); if (pg) { setd(c, c->y); c->y = w; } else { setd(c, c->x); c->x = w; } return 3 + px;
    case 0xCF: c->illegal = 2; return 2;              /* STOP */
    }
    int hi = op >> 4, lo = op & 15;
    if (hi >= 4 && hi <= 7) {
        if (lo == 1 || lo == 2 || lo == 5 || lo == 11 || (hi < 6 && lo == 14)) { c->illegal = 1; return 2; }
        if (hi == 4) { c->a = rmw(c, lo, c->a); return 2; }
        if (hi == 5) { c->b = rmw(c, lo, c->b); return 2; }
        if (hi == 6) ea = (u16)(idx + rd8(c->pc++)); else { ea = rd16(c->pc); c->pc += 2; }
        if (lo == 14) { c->pc = ea; return 3 + px; }
        m = rd8(ea); u8 r = rmw(c, lo, m); if (lo != 13) wr8(ea, r);
        return 6 + px; }
    if (hi >= 8) {
        static const u8 wide[16] = {0,0,0,1,0,0,0,0,0,0,0,0,1,0,1,0};
        int mode = hi & 3, bacc = hi >= 12, isw = wide[lo] && !(lo == 12 && 0);
        int st8 = lo == 7, stw = lo == 15 || (bacc && lo == 13), jsr = !bacc && lo == 13;
        if (mode == 0) {
            if (st8 || stw || jsr) { c->illegal = 1; return 2; }
            ea = c->pc; c->pc = (u16)(c->pc + (isw ? 2 : 1)); cy = 2;
        } else if (mode == 1) { ea = rd8(c->pc++); cy = 3; }
        else if (mode == 2) { ea = (u16)(idx + rd8(c->pc++)); cy = 4 + px; }
        else { ea = rd16(c->pc); c->pc += 2; cy = 4 + px; }
        if (mode == 1) cy += px;
        if (mode == 0) cy += px;
        u8 *acc = bacc ? &c->b : &c->a;
        u16 *ir = yreg ? &c->y : &c->x;
        switch (lo) {
        case 0x0: *acc = sub8(c, *acc, rd8(ea), 0); return cy;
        case 0x1: sub8(c, *acc, rd8(ea), 0); return cy;
        case 0x2: *acc = sub8(c, *acc, rd8(ea), c->cc & CC_C); return cy;
        case 0x3: w = rd16(ea); setd(c, bacc ? add16(c, D(c), w) : sub16(c, D(c), w)); return cy + 2;
        case 0x4: *acc = log8(c, *acc & rd8(ea)); return cy;
        case 0x5: log8(c, *acc & rd8(ea)); return cy;
        case 0x6: *acc = log8(c, rd8(ea)); return cy;
        case 0x7: log8(c, *acc); wr8(ea, *acc); return cy;
        case 0x8: *acc = log8(c, *acc ^ rd8(ea)); return cy;
        case 0x9: *acc = add8(c, *acc, rd8(ea), c->cc & CC_C); return cy;
        case 0xA: *acc = log8(c, *acc | rd8(ea)); return cy;
        case 0xB: *acc = add8(c, *acc, rd8(ea), 0); return cy;
        case 0xC: if (bacc) { setd(c, log16(c, rd16(ea))); return cy + 1; } sub16(c, *ir, rd16(ea)); return cy + 2;
        case 0xD: if (bacc) { log16(c, D(c)); wr16(ea, D(c)); return cy + 1; } push16(c, c->pc); c->pc = ea; return cy + 2;
        case 0xE: if (bacc) { *ir = log16(c, rd16(ea)); return cy + 1; } c->sp = log16(c, rd16(ea)); return cy + 1;
        default:  if (bacc) { log16(c, *ir); wr16(ea, *ir); return cy + 1; } log16(c, c->sp); wr16(ea, c->sp); return cy + 1;
        } }
    c->illegal = 1; return 2; }
#endif
