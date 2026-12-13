# CCPC Xmas Raffle Draw Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Two pages in the xmas2 (Gold & Pine) theme: a TV display showing 3 pickleball "dice" that reveal a winning number 1–200, and a control page with the Spin button.

**Architecture:** Both pages share one Firestore doc (atmos1, `pklmng-ccpc-election/xmas-raffle-2026`, stored as `{json, updatedAtMs}` like the Election app). The control writes state; the TV animates from changes. `?local` uses BroadcastChannel + localStorage instead, for testing on one machine.

**Tech Stack:** Plain HTML/JS ES modules, Firebase JS 13.4.0 from gstatic, `../config.js`.

**Spec:** Agreed in chat on 2026-12-13 (range 1–200; one press per ball; reveal order random; repeats allowed; drumroll + win sound; prize name; undo/reset).

## Global Constraints
- Ball 1 = 0–2, Ball 2 = 0–9, Ball 3 = 0–9; winning number always 1–200 (000 impossible, 2xx only 200).
- Each Spin press reveals one ball; which ball is random per draw.
- Theme matches vgcup.online/xmas2.

## Review Focus
- TV refreshed mid-draw: shows revealed balls without replaying.
- Spin pressed twice fast: one step per press, never skips past step 3.
- Undo when the TV shows that winner: TV returns to idle.
- Sound blocked until the TV page is clicked once.
- Save fails (rules/Wi-Fi): control shows a toast.

---

### Task 1: Draw logic — `xmas2/raffle-logic.js`, test `tests/raffle-logic.test.js`
- Produces: `pickNumber(rand=Math.random): number` (1–200), `toDigits(n): [d1,d2,d3]`, `pickOrder(rand): number[]` (permutation of 0,1,2), `newRound(prize, rand): {id, prize, number, digits, order, step:0}`.
- Test: 10 000 picks all in 1..200 and both 1 and 200 reachable with stubbed rand; `toDigits(7)=[0,0,7]`, `toDigits(200)=[2,0,0]`; order is a permutation.

### Task 2: Control page — `xmas2/control.html`
- Prize input, Spin (label shows which step), Undo last winner, Reset all (confirm), Sound toggle, Clear TV, winners list.

### Task 3: TV page — `xmas2/index.html (idle = backdrop, draw scene on spin)`
- 3 balls spin on step 1; ball `order[step-1]` stops per step; on step 3 winner overlay + confetti + fanfare; winners strip; click-to-start overlay for sound.

### Task 4: Verify + push
- `node tests/raffle-logic.test.js`; Playwright in `?local` mode drives control → screenshots of TV at each step; push to main.
