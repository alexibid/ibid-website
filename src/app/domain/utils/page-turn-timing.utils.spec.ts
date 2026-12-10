import { turnCoverDelayMs, turnTimingOf } from './page-turn-timing.utils';

describe('page turn timing', () => {
  it('should turn a page in 900 ms on a desktop and from 768 pixels wide', () => {
    expect(turnTimingOf(1, 768)).toEqual({ endMs: 900, revealMs: 900 });
    expect(turnTimingOf(-1, Number.POSITIVE_INFINITY)).toEqual({ endMs: 900, revealMs: 900 });
  });

  it('should reveal a phone page halfway through a forward turn and at the end of a backward turn', () => {
    expect(turnTimingOf(1, 767)).toEqual({ endMs: 580, revealMs: 290 });
    expect(turnTimingOf(-1, 375)).toEqual({ endMs: 580, revealMs: 580 });
    expect([turnCoverDelayMs(1), turnCoverDelayMs(-1)]).toEqual([120, 540]);
  });
});
